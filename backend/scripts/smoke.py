"""Quick local smoke test: run the orchestrator against every seeded break."""
import asyncio
import os
import sys

# allow `python scripts/smoke.py` from the backend dir
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

os.environ["DEMO_STEP_DELAY"] = "0"

from app.agents.orchestrator import run_orchestrator  # noqa: E402
from app.store import store  # noqa: E402


async def main() -> None:
    for b in store.list_breaks():
        print(f"\n=== {b['break_id']} expected={b['expected_root_cause']} ===")
        async for ev in run_orchestrator(b["break_id"]):
            if ev["kind"] == "classification":
                print(f"  classified -> {ev['cause']}")
            elif ev["kind"] == "final":
                p = ev["proposal"]
                print(
                    f"  proposal {p['proposal_id']} "
                    f"confidence={p['confidence']} kind={p['recommendation'].get('kind')}"
                )
            elif ev["kind"] == "error":
                print(f"  ERROR {ev['message']}")


if __name__ == "__main__":
    asyncio.run(main())
