"""
Orchestrator agent for the Security Not Found break flow.

In production this runs inside Bedrock AgentCore Runtime, built with the
Strands Agents framework on top of Claude Sonnet via Bedrock. Tool calls
are routed through AgentCore Gateway to four MCP servers.

For the executive demo we run a deterministic simulator that walks the same
decision tree and emits the same trace shape, so the UI experience is
identical to the live model. Set BEDROCK_MODE=live to switch to real
boto3 + bedrock-runtime InvokeModel calls.
"""
from __future__ import annotations

import asyncio
import os
from typing import AsyncIterator

from ..mcp_tools import (
    approvals,
    bloomberg_refdata,
    ivp_security_master,
    trade_breaks,
)
from .specialists import dispatch_specialist
from .trace import event

STEP_DELAY = float(os.getenv("DEMO_STEP_DELAY", "0.55"))


async def _pause() -> None:
    await asyncio.sleep(STEP_DELAY)


async def run_orchestrator(break_id: str) -> AsyncIterator[dict]:
    """
    Yield trace events as the orchestrator works the break end to end.
    The final event has kind == 'final' and carries the proposal payload.
    """
    yield event(
        "agent_start",
        agent="orchestrator",
        message=f"Orchestrator engaged for break {break_id}",
    )
    await _pause()

    # Step 1: pull break context from the trade-breaks MCP server
    yield event(
        "tool_call",
        server="trade-breaks",
        tool="get_break_context",
        args={"break_id": break_id},
    )
    ctx = trade_breaks.get_break_context(break_id)
    yield event("tool_result", server="trade-breaks", tool="get_break_context", result=ctx)
    await _pause()

    if not ctx.get("found"):
        yield event("error", message=f"Break {break_id} not found")
        return

    trade = ctx["trade"]
    isin = trade.get("isin_supplied")
    cusip = trade.get("cusip_supplied")

    yield event(
        "thought",
        agent="orchestrator",
        text=(
            f"Trade {trade['trade_id']} from {ctx['source_system']} references "
            f"ISIN {isin}. Step one: confirm the gap by querying the IVP master."
        ),
    )
    await _pause()

    # Step 2: confirm the miss in IVP
    yield event(
        "tool_call",
        server="ivp-security-master",
        tool="search_by_isin",
        args={"isin": isin},
    )
    ivp_hit = ivp_security_master.search_by_isin(isin) if isin else {"found": False}
    yield event(
        "tool_result",
        server="ivp-security-master",
        tool="search_by_isin",
        result=ivp_hit,
    )
    await _pause()

    # Step 3: pull Bloomberg reference data for enrichment + cause hints
    yield event(
        "tool_call",
        server="bloomberg-refdata",
        tool="lookup_by_isin",
        args={"isin": isin},
    )
    bbg_hit = bloomberg_refdata.lookup_by_isin(isin) if isin else {"found": False}
    yield event(
        "tool_result",
        server="bloomberg-refdata",
        tool="lookup_by_isin",
        result=bbg_hit,
    )
    await _pause()

    # Step 3b: pull corporate actions in case the break is a CA artifact
    ca_query_isin = isin
    yield event(
        "tool_call",
        server="bloomberg-refdata",
        tool="get_corporate_actions",
        args={"issuer_isin": ca_query_isin},
    )
    ca = bloomberg_refdata.get_corporate_actions(issuer_isin=ca_query_isin)
    yield event(
        "tool_result",
        server="bloomberg-refdata",
        tool="get_corporate_actions",
        result=ca,
    )
    await _pause()

    # Step 4: sub-classify into one of the 6 patterns
    cause, cause_reason = _classify_cause(ivp_hit, bbg_hit, ca, trade)
    yield event(
        "classification",
        agent="orchestrator",
        cause=cause,
        rationale=cause_reason,
    )
    await _pause()

    # Step 5: hand off to specialist
    yield event("handoff", to=f"specialist:{cause.lower()}", break_id=break_id)
    await _pause()

    proposal_payload = None
    async for ev in dispatch_specialist(
        cause=cause,
        break_id=break_id,
        trade=trade,
        ivp_hit=ivp_hit,
        bbg_hit=bbg_hit,
        corp_actions=ca,
    ):
        if ev["kind"] == "specialist_proposal":
            proposal_payload = ev["proposal"]
        yield ev

    if not proposal_payload:
        yield event("error", message="Specialist did not produce a proposal")
        return

    # Step 6: stage proposal for human approval
    yield event(
        "tool_call",
        server="approvals",
        tool="create_proposal",
        args={"break_id": break_id, "confidence": proposal_payload["confidence"]},
    )
    record = approvals.create_proposal(
        break_id=break_id,
        recommendation=proposal_payload["recommendation"],
        confidence=proposal_payload["confidence"],
        rationale=proposal_payload["rationale"],
    )
    yield event("tool_result", server="approvals", tool="create_proposal", result=record)
    await _pause()

    yield event(
        "final",
        agent="orchestrator",
        message="Recommendation staged for analyst approval.",
        proposal=record,
    )


def _classify_cause(ivp_hit: dict, bbg_hit: dict, ca: dict, trade: dict) -> tuple[str, str]:
    """
    Deterministic cause classifier covering the six patterns the CIO described.
    The real model would use the same signals plus free-form reasoning.
    """
    ivp_found = ivp_hit.get("found", False)
    bbg_found = bbg_hit.get("found", False)
    actions = ca.get("actions", [])

    # Corporate-action driven causes
    for a in actions:
        if a["type"] == "SPINOFF":
            return (
                "SPINOFF",
                f"Bloomberg shows a spinoff effective {a['effective_date']} "
                f"({a['details']}). The new entity is not yet in the IVP master.",
            )
        if a["type"] == "MERGER":
            return (
                "MERGER",
                f"Bloomberg shows a merger effective {a['effective_date']} "
                f"({a['details']}). The acquired ticker has been delisted.",
            )
        if a["type"] == "STOCK_SPLIT":
            return (
                "STOCK_SPLIT",
                f"Bloomberg reports a {a['ratio']} split effective {a['effective_date']}. "
                f"Quantities and prices in IVP are stale.",
            )

    # Identifier mismatch: IVP has the same instrument under a different identifier.
    # Require ticker, asset class, and currency to match so a bond doesn't get
    # confused with the equity it shares a ticker root with.
    if not ivp_found and bbg_found:
        bbg_rec = bbg_hit["record"]
        ticker_root = bbg_rec["ticker"].split(" ")[0].upper()
        for s in ivp_security_master.store.securities:
            if (
                s.get("ticker", "").upper() == ticker_root
                and s.get("asset_class") == bbg_rec.get("asset_class")
                and s.get("currency") == bbg_rec.get("currency")
                and s["isin"] != bbg_rec["isin"]
            ):
                return (
                    "IDENTIFIER_MISMATCH",
                    f"IVP holds {ticker_root} under ISIN {s['isin']} but the trade was "
                    f"booked with {trade.get('isin_supplied')}. Likely identifier mismatch.",
                )

    # Timing race: Bloomberg shows a recent first-traded date
    if bbg_found and bbg_hit["record"].get("first_traded_date"):
        return (
            "TIMING_RACE",
            f"Bloomberg reports first_traded_date {bbg_hit['record']['first_traded_date']}. "
            f"The trade was executed before the security made it into the IVP master.",
        )

    # Default: missing record
    return (
        "MISSING_RECORD",
        "Security exists in Bloomberg reference data but has no record in the IVP master. "
        "Standard onboarding gap.",
    )
