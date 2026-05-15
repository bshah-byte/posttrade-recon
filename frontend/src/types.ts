export interface TradeBreak {
  break_id: string;
  captured_at: string;
  source_system: "CALYPSO" | "GENEVA" | "ALADDIN";
  break_type: string;
  status: "OPEN" | "IN_REVIEW" | "RESOLVED" | "REJECTED";
  trade: {
    trade_id: string;
    trade_date: string;
    settle_date: string;
    side: "BUY" | "SELL";
    quantity: number;
    price: number;
    currency: string;
    instrument_hint: string;
    isin_supplied?: string;
    cusip_supplied?: string;
    counterparty: string;
    portfolio: string;
  };
  raw_error: string;
  expected_root_cause?: string;
}

export interface Proposal {
  proposal_id: string;
  break_id: string;
  recommendation: Record<string, unknown>;
  confidence: number;
  rationale: string;
  status: "PENDING_APPROVAL" | "APPROVED" | "REJECTED";
  created_at: string;
  decided_at?: string;
  analyst?: string;
  analyst_comment?: string;
}

export type TraceEvent =
  | {
      id: string;
      ts: string;
      kind: "agent_start";
      agent: string;
      message: string;
    }
  | {
      id: string;
      ts: string;
      kind: "thought";
      agent: string;
      text: string;
    }
  | {
      id: string;
      ts: string;
      kind: "tool_call";
      server: string;
      tool: string;
      args: Record<string, unknown>;
    }
  | {
      id: string;
      ts: string;
      kind: "tool_result";
      server: string;
      tool: string;
      result: Record<string, unknown>;
    }
  | {
      id: string;
      ts: string;
      kind: "classification";
      agent: string;
      cause: string;
      rationale: string;
    }
  | {
      id: string;
      ts: string;
      kind: "handoff";
      to: string;
      break_id: string;
    }
  | {
      id: string;
      ts: string;
      kind: "specialist_proposal";
      proposal: {
        recommendation: Record<string, unknown>;
        confidence: number;
        rationale: string;
      };
    }
  | {
      id: string;
      ts: string;
      kind: "final";
      agent: string;
      message: string;
      proposal: Proposal;
    }
  | {
      id: string;
      ts: string;
      kind: "error";
      message: string;
    };
