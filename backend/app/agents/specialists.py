"""
Specialist sub-agents. Each one handles a specific sub-cause of
'Security Not Found' and produces a concrete recommendation.

In production each is a separately deployed Strands agent within
AgentCore Runtime, with scoped IAM and its own toolset.
"""
from __future__ import annotations

import asyncio
import os
from typing import AsyncIterator

from ..mcp_tools import bloomberg_refdata, ivp_security_master
from .trace import event

STEP_DELAY = float(os.getenv("DEMO_STEP_DELAY", "0.55"))


async def _pause() -> None:
    await asyncio.sleep(STEP_DELAY)


async def dispatch_specialist(
    cause: str,
    break_id: str,
    trade: dict,
    ivp_hit: dict,
    bbg_hit: dict,
    corp_actions: dict,
) -> AsyncIterator[dict]:
    handler = {
        "MISSING_RECORD": _handle_missing_record,
        "TIMING_RACE": _handle_timing_race,
        "STOCK_SPLIT": _handle_stock_split,
        "SPINOFF": _handle_spinoff,
        "MERGER": _handle_merger,
        "IDENTIFIER_MISMATCH": _handle_identifier_mismatch,
    }.get(cause, _handle_missing_record)

    async for ev in handler(break_id, trade, ivp_hit, bbg_hit, corp_actions):
        yield ev


# --------------------------------------------------------------------------- helpers
def _next_internal_id() -> str:
    existing = [int(s["internal_id"].split("-")[1]) for s in ivp_security_master.store.securities]
    return f"SEC-{max(existing) + 1:03d}"


# --------------------------------------------------------------------------- specialists
async def _handle_missing_record(
    break_id: str, trade: dict, ivp_hit: dict, bbg_hit: dict, corp_actions: dict
):
    yield event(
        "agent_start",
        agent="specialist:missing-record",
        message="Specialist engaged: build IVP onboarding record from Bloomberg.",
    )
    await _pause()

    if not bbg_hit.get("found"):
        yield event(
            "thought",
            agent="specialist:missing-record",
            text="Bloomberg also missing the instrument; escalate to operations.",
        )
        proposal = {
            "recommendation": {
                "action": "ESCALATE",
                "target": "Operations",
                "details": "Neither IVP nor Bloomberg have a record. Manual review required.",
            },
            "confidence": 0.45,
            "rationale": "Both reference sources empty for the supplied identifiers.",
        }
        yield event("specialist_proposal", proposal=proposal)
        return

    rec = bbg_hit["record"]
    new_record = {
        "internal_id": _next_internal_id(),
        "isin": rec["isin"],
        "cusip": rec.get("cusip"),
        "ticker": rec["ticker"].split(" ")[0],
        "name": rec["name"],
        "asset_class": rec["asset_class"],
        "currency": rec["currency"],
        "country": rec["country"],
        "active": True,
        "source": "bloomberg-refdata",
    }

    yield event(
        "tool_call",
        server="ivp-security-master",
        tool="propose_update",
        args={"operation": "UPSERT", "isin": new_record["isin"]},
    )
    proposal_payload = ivp_security_master.propose_update(
        record=new_record,
        reason=f"Onboard new instrument from Bloomberg to resolve break {break_id}.",
    )
    yield event(
        "tool_result",
        server="ivp-security-master",
        tool="propose_update",
        result=proposal_payload,
    )
    await _pause()

    yield event(
        "specialist_proposal",
        proposal={
            "recommendation": proposal_payload,
            "confidence": 0.92,
            "rationale": (
                f"Bloomberg returned a clean match for ISIN {rec['isin']}. "
                f"Onboarding into IVP unblocks trade {trade['trade_id']}."
            ),
        },
    )


async def _handle_timing_race(
    break_id: str, trade: dict, ivp_hit: dict, bbg_hit: dict, corp_actions: dict
):
    yield event(
        "agent_start",
        agent="specialist:timing-race",
        message="Specialist engaged: timing race between trading and reference onboarding.",
    )
    await _pause()
    rec = bbg_hit["record"]
    new_record = {
        "internal_id": _next_internal_id(),
        "isin": rec["isin"],
        "cusip": rec.get("cusip"),
        "ticker": rec["ticker"].split(" ")[0],
        "name": rec["name"],
        "asset_class": rec["asset_class"],
        "currency": rec["currency"],
        "country": rec["country"],
        "active": True,
        "source": "bloomberg-refdata",
        "expedited": True,
    }
    proposal_payload = ivp_security_master.propose_update(
        record=new_record,
        reason=(
            f"Expedite onboarding: Bloomberg first_traded_date "
            f"{rec.get('first_traded_date')}; trade preceded reference data sync."
        ),
    )
    yield event(
        "tool_result",
        server="ivp-security-master",
        tool="propose_update",
        result=proposal_payload,
    )
    yield event(
        "specialist_proposal",
        proposal={
            "recommendation": proposal_payload,
            "confidence": 0.88,
            "rationale": (
                "Trade booked before the daily security master refresh picked up the "
                "instrument. Expedited onboarding closes the timing race."
            ),
        },
    )


async def _handle_stock_split(
    break_id: str, trade: dict, ivp_hit: dict, bbg_hit: dict, corp_actions: dict
):
    yield event(
        "agent_start",
        agent="specialist:stock-split",
        message="Specialist engaged: apply stock split adjustment.",
    )
    await _pause()
    action = next((a for a in corp_actions["actions"] if a["type"] == "STOCK_SPLIT"), None)
    if not action:
        yield event("error", message="No stock split found despite classification")
        return
    proposal_payload = {
        "kind": "IVP_CORP_ACTION_ADJUSTMENT",
        "target_system": "IVP_SECURITY_MASTER",
        "operation": "ADJUST",
        "isin": action["issuer_isin"],
        "ratio": action["ratio"],
        "effective_date": action["effective_date"],
        "details": action["details"],
    }
    yield event(
        "tool_result",
        server="ivp-security-master",
        tool="propose_update",
        result=proposal_payload,
    )
    yield event(
        "specialist_proposal",
        proposal={
            "recommendation": proposal_payload,
            "confidence": 0.94,
            "rationale": (
                f"Quantities for {action['issuer_ticker']} are stale by ratio "
                f"{action['ratio']} since {action['effective_date']}. Adjust IVP record."
            ),
        },
    )


async def _handle_spinoff(
    break_id: str, trade: dict, ivp_hit: dict, bbg_hit: dict, corp_actions: dict
):
    yield event(
        "agent_start",
        agent="specialist:spinoff",
        message="Specialist engaged: onboard spun-off entity and link parent.",
    )
    await _pause()
    action = next((a for a in corp_actions["actions"] if a["type"] == "SPINOFF"), None)
    if not action:
        yield event("error", message="No spinoff found despite classification")
        return
    proposal_payload = {
        "kind": "IVP_SPINOFF_ONBOARDING",
        "target_system": "IVP_SECURITY_MASTER",
        "operation": "INSERT_AND_LINK",
        "parent_isin": action["issuer_isin"],
        "child_isin": action["child_isin"],
        "child_ticker": action["child_ticker"],
        "effective_date": action["effective_date"],
        "details": action["details"],
    }
    yield event(
        "tool_result",
        server="ivp-security-master",
        tool="propose_update",
        result=proposal_payload,
    )
    yield event(
        "specialist_proposal",
        proposal={
            "recommendation": proposal_payload,
            "confidence": 0.90,
            "rationale": (
                f"Trade references the spun-off entity {action['child_ticker']}. "
                f"Onboarding the child instrument and linking to parent closes the gap."
            ),
        },
    )


async def _handle_merger(
    break_id: str, trade: dict, ivp_hit: dict, bbg_hit: dict, corp_actions: dict
):
    yield event(
        "agent_start",
        agent="specialist:merger",
        message="Specialist engaged: handle delisted target post-merger.",
    )
    await _pause()
    action = next((a for a in corp_actions["actions"] if a["type"] == "MERGER"), None)
    if not action:
        yield event("error", message="No merger found despite classification")
        return
    proposal_payload = {
        "kind": "IVP_MERGER_RESOLUTION",
        "target_system": "IVP_SECURITY_MASTER",
        "operation": "MARK_DELISTED_AND_REROUTE",
        "delisted_isin": action.get("target_isin"),
        "delisted_ticker": action.get("target_ticker"),
        "effective_date": action["effective_date"],
        "details": action["details"],
    }
    yield event(
        "tool_result",
        server="ivp-security-master",
        tool="propose_update",
        result=proposal_payload,
    )
    yield event(
        "specialist_proposal",
        proposal={
            "recommendation": proposal_payload,
            "confidence": 0.91,
            "rationale": (
                f"Target {action.get('target_ticker')} delisted on "
                f"{action['effective_date']} as part of merger. Mark delisted and route "
                f"trade to cash settlement workflow."
            ),
        },
    )


async def _handle_identifier_mismatch(
    break_id: str, trade: dict, ivp_hit: dict, bbg_hit: dict, corp_actions: dict
):
    yield event(
        "agent_start",
        agent="specialist:identifier-mismatch",
        message="Specialist engaged: reconcile identifier discrepancy.",
    )
    await _pause()
    rec = bbg_hit.get("record", {})
    ticker_root = rec.get("ticker", "").split(" ")[0]
    canonical = next(
        (s for s in ivp_security_master.store.securities if s.get("ticker") == ticker_root), None
    )
    proposal_payload = {
        "kind": "IVP_IDENTIFIER_RECONCILE",
        "target_system": "IVP_SECURITY_MASTER",
        "operation": "MAP_ALIAS",
        "canonical_internal_id": canonical["internal_id"] if canonical else None,
        "alias_isin": trade.get("isin_supplied"),
        "alias_cusip": trade.get("cusip_supplied"),
        "details": (
            f"Map booking identifier {trade.get('isin_supplied')} to canonical IVP "
            f"record for {ticker_root}."
        ),
    }
    yield event(
        "tool_result",
        server="ivp-security-master",
        tool="propose_update",
        result=proposal_payload,
    )
    yield event(
        "specialist_proposal",
        proposal={
            "recommendation": proposal_payload,
            "confidence": 0.86,
            "rationale": (
                f"IVP already holds {ticker_root}. Adding the booking identifier as an "
                f"alias resolves the break without creating a duplicate security."
            ),
        },
    )
