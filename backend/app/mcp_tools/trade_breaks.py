"""MCP server: trade-breaks. Surfaces breaks coming out of the reconciliation engine."""
from __future__ import annotations

from ..store import store

SERVER_NAME = "trade-breaks"


def list_breaks(status: str | None = None, break_type: str | None = None) -> dict:
    items = store.list_breaks()
    if status:
        items = [b for b in items if b["status"] == status]
    if break_type:
        items = [b for b in items if b["break_type"] == break_type]
    return {"count": len(items), "items": items}


def get_break(break_id: str) -> dict:
    b = store.get_break(break_id)
    if not b:
        return {"found": False, "break_id": break_id}
    return {"found": True, "record": b}


def get_break_context(break_id: str) -> dict:
    """Return the trade and error context an agent needs to triage the break."""
    b = store.get_break(break_id)
    if not b:
        return {"found": False, "break_id": break_id}
    return {
        "found": True,
        "break_id": b["break_id"],
        "source_system": b["source_system"],
        "captured_at": b["captured_at"],
        "raw_error": b["raw_error"],
        "trade": b["trade"],
    }
