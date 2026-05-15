"""MCP server: approvals. Records HITL proposals and analyst decisions."""
from __future__ import annotations

from ..store import store

SERVER_NAME = "approvals"


def create_proposal(break_id: str, recommendation: dict, confidence: float, rationale: str) -> dict:
    payload = {
        "break_id": break_id,
        "recommendation": recommendation,
        "confidence": confidence,
        "rationale": rationale,
    }
    return store.create_proposal(payload)


def list_proposals() -> dict:
    items = store.list_proposals()
    return {"count": len(items), "items": items}


def get_proposal(proposal_id: str) -> dict:
    p = store.get_proposal(proposal_id)
    if not p:
        return {"found": False, "proposal_id": proposal_id}
    return {"found": True, "record": p}


def record_decision(proposal_id: str, decision: str, analyst: str, comment: str = "") -> dict:
    p = store.decide_proposal(proposal_id, decision, analyst, comment)
    if not p:
        return {"found": False, "proposal_id": proposal_id}
    return {"found": True, "record": p}
