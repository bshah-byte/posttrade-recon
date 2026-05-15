"""MCP server: bloomberg-refdata (mock). Stand-in for Bloomberg reference data."""
from __future__ import annotations

from ..store import store

SERVER_NAME = "bloomberg-refdata"


def search_security(query: str) -> dict:
    """Search Bloomberg by ISIN, CUSIP, or ticker."""
    q = query.strip().upper()
    for r in store.bloomberg:
        if (
            r["isin"].upper() == q
            or r.get("cusip", "").upper() == q
            or r["ticker"].upper().startswith(q)
        ):
            return {"found": True, "record": r}
    return {"found": False, "query": query}


def lookup_by_isin(isin: str) -> dict:
    for r in store.bloomberg:
        if r["isin"].upper() == isin.upper():
            return {"found": True, "record": r}
    return {"found": False, "isin": isin}


def get_corporate_actions(issuer_isin: str | None = None, ticker: str | None = None) -> dict:
    """Return corporate actions for an issuer."""
    matches = []
    for ca in store.corp_actions:
        if issuer_isin and ca["issuer_isin"].upper() == issuer_isin.upper():
            matches.append(ca)
        elif ticker and ca["issuer_ticker"].upper() == ticker.upper():
            matches.append(ca)
        elif ca.get("target_isin", "").upper() == (issuer_isin or "").upper():
            matches.append(ca)
        elif ca.get("child_isin", "").upper() == (issuer_isin or "").upper():
            matches.append(ca)
    return {"count": len(matches), "actions": matches}
