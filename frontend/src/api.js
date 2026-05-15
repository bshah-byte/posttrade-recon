const base = "";
async function json(res) {
    if (!res.ok) {
        const txt = await res.text();
        throw new Error(`${res.status} ${txt}`);
    }
    return res.json();
}
export const api = {
    async listBreaks() {
        return json(await fetch(`${base}/api/breaks`));
    },
    async getBreak(id) {
        return json(await fetch(`${base}/api/breaks/${id}`));
    },
    async listProposals() {
        return json(await fetch(`${base}/api/proposals`));
    },
    async decide(proposalId, decision, analyst, comment = "") {
        return json(await fetch(`${base}/api/proposals/${proposalId}/decide`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ decision, analyst, comment }),
        }));
    },
};
export function openTriageStream(breakId, onEvent, onClose) {
    const proto = window.location.protocol === "https:" ? "wss" : "ws";
    const ws = new WebSocket(`${proto}://${window.location.host}/ws/triage/${breakId}`);
    ws.onmessage = (msg) => {
        try {
            onEvent(JSON.parse(msg.data));
        }
        catch (e) {
            console.error("bad ws message", e);
        }
    };
    ws.onclose = () => onClose?.();
    ws.onerror = () => onClose?.();
    return ws;
}
