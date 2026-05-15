"""In-memory data store seeded from JSON. In production this is DynamoDB + S3."""
from __future__ import annotations

import json
import threading
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from uuid import uuid4

DATA_DIR = Path(__file__).resolve().parent.parent / "data"


def _load(filename: str) -> Any:
    return json.loads((DATA_DIR / filename).read_text())


class Store:
    """Thread-safe in-memory store. Mirrors the DynamoDB tables from the architecture."""

    def __init__(self) -> None:
        self._lock = threading.RLock()
        self.securities: list[dict] = _load("securities.json")["ivp_security_master"]
        self.bloomberg: list[dict] = _load("bloomberg.json")["bloomberg_refdata"]
        self.corp_actions: list[dict] = _load("corporate_actions.json")["corporate_actions"]
        self.breaks: list[dict] = _load("trade_breaks.json")["trade_breaks"]
        self.proposals: dict[str, dict] = {}
        self.audit: list[dict] = []

    # ------------------------------------------------------------------ breaks
    def list_breaks(self) -> list[dict]:
        with self._lock:
            return [dict(b) for b in self.breaks]

    def get_break(self, break_id: str) -> dict | None:
        with self._lock:
            for b in self.breaks:
                if b["break_id"] == break_id:
                    return dict(b)
        return None

    def update_break_status(self, break_id: str, status: str) -> None:
        with self._lock:
            for b in self.breaks:
                if b["break_id"] == break_id:
                    b["status"] = status
                    return

    # ------------------------------------------------------------------ proposals
    def create_proposal(self, payload: dict) -> dict:
        with self._lock:
            proposal_id = f"PRP-{uuid4().hex[:8].upper()}"
            record = {
                "proposal_id": proposal_id,
                "created_at": datetime.now(timezone.utc).isoformat(),
                "status": "PENDING_APPROVAL",
                **payload,
            }
            self.proposals[proposal_id] = record
            return dict(record)

    def list_proposals(self) -> list[dict]:
        with self._lock:
            return [dict(p) for p in self.proposals.values()]

    def get_proposal(self, proposal_id: str) -> dict | None:
        with self._lock:
            p = self.proposals.get(proposal_id)
            return dict(p) if p else None

    def decide_proposal(self, proposal_id: str, decision: str, analyst: str, comment: str = "") -> dict | None:
        with self._lock:
            p = self.proposals.get(proposal_id)
            if not p:
                return None
            p["status"] = "APPROVED" if decision.upper() == "APPROVE" else "REJECTED"
            p["decided_at"] = datetime.now(timezone.utc).isoformat()
            p["analyst"] = analyst
            p["analyst_comment"] = comment
            self.audit.append(
                {
                    "ts": p["decided_at"],
                    "actor": analyst,
                    "action": p["status"],
                    "proposal_id": proposal_id,
                    "break_id": p.get("break_id"),
                }
            )
            if p["status"] == "APPROVED" and p.get("break_id"):
                self.update_break_status(p["break_id"], "RESOLVED")
            return dict(p)

    def append_audit(self, event: dict) -> None:
        with self._lock:
            self.audit.append({"ts": datetime.now(timezone.utc).isoformat(), **event})


store = Store()
