export default function Architecture() {
  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs uppercase tracking-wider text-accent-400 font-semibold">
          Reference architecture
        </div>
        <h1 className="text-2xl font-semibold text-white mt-1">
          AWS Bedrock + Bedrock AgentCore
        </h1>
        <p className="text-sm text-slate-400 mt-1 max-w-3xl">
          The demo runs locally to keep the executive presentation crisp. The mapping below shows
          which AWS services back each block when this lifts into Verition's UAT environment.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Group title="Frontend">
          <Item name="React UI" aws="S3 + CloudFront + Cognito" />
        </Group>
        <Group title="API & control plane">
          <Item name="FastAPI" aws="API Gateway (REST + WS) + Lambda" />
          <Item name="Trace stream" aws="API Gateway WebSocket + AgentCore Observability" />
        </Group>
        <Group title="Agentic core">
          <Item name="Orchestrator agent" aws="Bedrock AgentCore Runtime · Strands · Claude Sonnet" />
          <Item name="Specialist sub-agents" aws="AgentCore Runtime (one per cause)" />
          <Item name="Tool gateway" aws="AgentCore Gateway (MCP front door)" />
          <Item name="Memory" aws="AgentCore Memory (session + long-term)" />
          <Item name="Identity" aws="AgentCore Identity (OAuth, workload identity)" />
        </Group>
        <Group title="MCP servers (mock)">
          <Item name="ivp-security-master" aws="Lambda or Fargate · FastMCP" />
          <Item name="bloomberg-refdata" aws="Lambda or Fargate · FastMCP" />
          <Item name="trade-breaks" aws="Lambda · pulls from Calypso/Geneva/Aladdin" />
          <Item name="approvals" aws="Lambda · DynamoDB-backed" />
        </Group>
        <Group title="Data plane">
          <Item name="Breaks, Proposals, Audit" aws="DynamoDB (single-table)" />
          <Item name="Seed and corpus" aws="S3" />
          <Item name="Ingestion schedule" aws="EventBridge + Lambda" />
        </Group>
        <Group title="Operational guardrails">
          <Item name="Tracing & spans" aws="AgentCore Observability → CloudWatch" />
          <Item name="Audit log" aws="DynamoDB stream → S3 (immutable)" />
          <Item name="Secrets / connectivity" aws="Secrets Manager · PrivateLink to on-prem" />
        </Group>
      </div>

      <div className="card p-6">
        <div className="text-sm font-semibold text-white mb-3">End-to-end flow</div>
        <ol className="space-y-2 text-sm text-slate-300 list-decimal pl-5">
          <li>Reconciliation engine emits a break to the trade-breaks MCP server.</li>
          <li>Analyst opens the break and triggers “Triage with AI.”</li>
          <li>API Lambda invokes AgentCore Runtime with the break id.</li>
          <li>
            Orchestrator pulls full context, queries IVP master and Bloomberg via Gateway, and
            sub-classifies into one of six causes.
          </li>
          <li>Specialist enriches and drafts a concrete recommendation.</li>
          <li>Approvals MCP records a pending proposal with full rationale.</li>
          <li>
            Analyst approves; the system writes back to IVP and emits an audit event. High-confidence
            patterns can later be promoted to auto-resolution.
          </li>
        </ol>
      </div>
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="card p-5">
      <div className="text-xs uppercase tracking-wide text-slate-400 mb-3">{title}</div>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function Item({ name, aws }: { name: string; aws: string }) {
  return (
    <div className="rounded-lg border border-white/5 bg-white/[0.03] px-3 py-2">
      <div className="text-sm text-white">{name}</div>
      <div className="text-xs text-slate-400">{aws}</div>
    </div>
  );
}
