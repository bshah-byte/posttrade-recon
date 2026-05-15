"""MCP server: ivp-security-master (mock). Exposes read + propose-update tools."""
from __future__ import annotations

from ..store import store

SERVER_NAME = "ivp-security-master"


def search_by_isin(isin: str) -> dict:
    """Look up a security in the IVP Security Master by ISIN."""
    for s in store.securities:
        if s["isin"].upper() == isin.upper():
            return {"found": True, "record": s}
    return {"found": False, "isin": isin}


def search_by_cusip(cusip: str) -> dict:
    """Look up a security by CUSIP."""
    for s in store.securities:
        if s.get("cusip", "").upper() == cusip.upper():
            return {"found": True, "record": s}
    return {"found": False, "cusip": cusip}


def get_security(internal_id: str) -> dict:
    """Fetch a security by IVP internal id."""
    for s in store.securities:
        if s["internal_id"] == internal_id:
            return {"found": True, "record": s}
    return {"found": False, "internal_id": internal_id}


def propose_update(record: dict, reason: str) -> dict:
    """
    Build a proposed write back to the IVP master. Does NOT persist to IVP;
    in the real system this stages an update that requires analyst approval.
    """
    return {
        "kind": "IVP_UPDATE_PROPOSAL",
        "target_system": "IVP_SECURITY_MASTER",
        "operation": "UPSERT",
        "record": record,
        "reason": reason,
    }
