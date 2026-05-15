import type { Proposal, TradeBreak } from "./types";

const base = "";

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`${res.status} ${txt}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  async listBreaks(): Promise<{ count: number; items: TradeBreak[] }> {
    return json(await fetch(`${base}/api/breaks`));
  },
  async getBreak(id: string): Promise<TradeBreak> {
    return json(await fetch(`${base}/api/breaks/${id}`));
  },
  async listProposals(): Promise<{ count: number; items: Proposal[] }> {
    return json(await fetch(`${base}/api/proposals`));
  },
  async decide(
    proposalId: string,
    decision: "APPROVE" | "REJECT",
    analyst: string,
    comment = "",
  ): Promise<Proposal> {
    return json(
      await fetch(`${base}/api/proposals/${proposalId}/decide`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ decision, analyst, comment }),
      }),
    );
  },
};

export function openTriageStream(
  breakId: string,
  onEvent: (ev: unknown) => void,
  onClose?: () => void,
): WebSocket {
  const proto = window.location.protocol === "https:" ? "wss" : "ws";
  const ws = new WebSocket(`${proto}://${window.location.host}/ws/triage/${breakId}`);
  ws.onmessage = (msg) => {
    try {
      onEvent(JSON.parse(msg.data));
    } catch (e) {
      console.error("bad ws message", e);
    }
  };
  ws.onclose = () => onClose?.();
  ws.onerror = () => onClose?.();
  return ws;
}
