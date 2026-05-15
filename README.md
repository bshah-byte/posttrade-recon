# Verition Post-Trade Reconciliation — Agentic AI Demo

Executive demo of an agentic AI workflow for resolving "Security Not Found" trade breaks, modeled on AWS Bedrock + Bedrock AgentCore with MCP-backed tools.

## What this demo shows

1. A reconciliation engine that produces trade breaks from upstream systems (Calypso, Geneva, Aladdin)
2. An **Orchestrator Agent** that pulls full break context, sub-classifies the cause into one of six patterns, and routes to a specialist
3. **Specialist sub-agents** that query mock IVP Security Master and mock Bloomberg reference data via MCP-style tools, then produce a recommendation
4. **Human-in-the-loop approval** before any update is written back to the security master
5. A live **agent trace viewer** so the executive audience can see the reasoning, tool calls, and results in real time

## Architecture (mapped to AWS services)

```
React UI  ──>  FastAPI (stand-in for API Gateway + Lambda)  ──>  Agent Runner
                                                                    │
                                                                    │  MCP-style tool calls
                                                                    ▼
                                              ┌───────────────────────────────────────┐
                                              │  ivp-security-master  (mock IVP)      │
                                              │  bloomberg-refdata    (mock Bloomberg)│
                                              │  trade-breaks         (event source)  │
                                              │  approvals            (HITL store)    │
                                              └───────────────────────────────────────┘
```

In production these become:
- React UI → S3 + CloudFront + Cognito
- FastAPI → API Gateway + Lambda
- Agent Runner → **Bedrock AgentCore Runtime** (Strands Agents on Claude Sonnet via Bedrock)
- MCP tools → **Bedrock AgentCore Gateway** fronting four MCP servers (Lambda or Fargate)
- DynamoDB + S3 for persistence; AgentCore Memory for session state; AgentCore Identity for OAuth to Bloomberg/IVP; AgentCore Observability for traces

## Quick start

Two terminals.

### Terminal 1 — backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### Terminal 2 — frontend

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173

## Demo script (5 minutes)

1. Land on the dashboard, point out the seven open "Security Not Found" breaks across Calypso/Geneva/Aladdin
2. Click into break `BRK-1042` (Apple bond, missing in IVP)
3. Click **Triage with AI** — the trace panel streams the orchestrator's steps, sub-classification, and Bloomberg lookups
4. Show the recommendation: "Insert ISIN US037833DX25 into IVP Security Master with the following fields..."
5. Click **Approve** on the human-in-the-loop drawer. The break flips to RESOLVED and is logged for audit.
6. Show one corporate-action case (`BRK-1047`, AT&T spinoff) to illustrate that the same orchestrator routes to a different specialist.

## Switching to real Bedrock

Set `BEDROCK_MODE=live` and provide AWS credentials with `bedrock:InvokeModel` permissions. The agent runner will call Claude Sonnet via `boto3` instead of the deterministic simulator. The MCP tool surface is unchanged.
