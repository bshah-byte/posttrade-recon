"""FastAPI server. Stand-in for API Gateway + Lambda in production."""
from __future__ import annotations

from typing import Any

from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from .agents.orchestrator import run_orchestrator
from .mcp_tools import approvals, trade_breaks
from .store import store

app = FastAPI(title="Verition Post-Trade Reconciliation Demo", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class DecisionPayload(BaseModel):
    decision: str  # APPROVE | REJECT
    analyst: str
    comment: str = ""


@app.get("/api/health")
async def health() -> dict[str, Any]:
    return {"ok": True, "service": "verition-recon-poc"}


@app.get("/api/breaks")
async def list_breaks() -> dict[str, Any]:
    return trade_breaks.list_breaks(break_type="SECURITY_NOT_FOUND")


@app.get("/api/breaks/{break_id}")
async def get_break(break_id: str) -> dict[str, Any]:
    res = trade_breaks.get_break(break_id)
    if not res.get("found"):
        raise HTTPException(status_code=404, detail="Break not found")
    return res["record"]


@app.get("/api/proposals")
async def list_proposals() -> dict[str, Any]:
    return approvals.list_proposals()


@app.get("/api/proposals/{proposal_id}")
async def get_proposal(proposal_id: str) -> dict[str, Any]:
    res = approvals.get_proposal(proposal_id)
    if not res.get("found"):
        raise HTTPException(status_code=404, detail="Proposal not found")
    return res["record"]


@app.post("/api/proposals/{proposal_id}/decide")
async def decide_proposal(proposal_id: str, payload: DecisionPayload) -> dict[str, Any]:
    if payload.decision.upper() not in {"APPROVE", "REJECT"}:
        raise HTTPException(status_code=400, detail="decision must be APPROVE or REJECT")
    res = approvals.record_decision(
        proposal_id=proposal_id,
        decision=payload.decision,
        analyst=payload.analyst,
        comment=payload.comment,
    )
    if not res.get("found"):
        raise HTTPException(status_code=404, detail="Proposal not found")
    return res["record"]


@app.get("/api/audit")
async def get_audit() -> dict[str, Any]:
    return {"count": len(store.audit), "events": list(store.audit)}


@app.websocket("/ws/triage/{break_id}")
async def triage_ws(ws: WebSocket, break_id: str) -> None:
    await ws.accept()
    try:
        async for ev in run_orchestrator(break_id):
            await ws.send_json(ev)
        await ws.close()
    except WebSocketDisconnect:
        return
