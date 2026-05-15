"""Trace events emitted by the orchestrator and specialists."""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any
from uuid import uuid4


def event(kind: str, **fields: Any) -> dict:
    return {
        "id": uuid4().hex[:8],
        "ts": datetime.now(timezone.utc).isoformat(),
        "kind": kind,
        **fields,
    }
