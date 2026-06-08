# FlowForge — project conventions for Claude Code

A mini workflow-automation engine: React Flow canvas (frontend) + FastAPI execution engine (backend). Users compose graphs of Python-code nodes and run them; `None` outputs skip downstream branches.

## Architecture
- `backend/app/models.py` — Pydantic v2 schemas; single source of truth, mirror React Flow's node/edge shape.
- `backend/app/engine.py` — topological sort (Kahn) + join/barrier + skip propagation. The heart of the system.
- `backend/app/sandbox.py` + `runner.py` — run one node's code in a subprocess with a timeout. Parent/child talk via a JSON envelope on stdin/stdout.
- `backend/app/main.py` — FastAPI routes; `store.py`/`db.py` — SQLite persistence.
- `frontend/src/store.ts` — Zustand store (nodes, edges, selection, run results).
- `frontend/src/components/CodeNode.tsx` — custom node with dynamic handles; calls `useUpdateNodeInternals`.

## Conventions
- Python 3.11+, Pydantic v2 (`model_dump`, not `.dict()`), type hints everywhere, no `print` debugging left in.
- TypeScript strict; React Flow v12 (`@xyflow/react`); functional components + hooks.
- Keep node data shape identical between `NodeData` (Pydantic) and `FlowNodeData` (TS) so JSON round-trips with no mapping.
- Readability over cleverness. No dead code. Small, focused commits.

## Execution rules (don't regress these)
- A node runs only when ALL connected input handles have a value (join/barrier).
- An output value of `None` or a missing key does not fire that edge.
- A skipped or errored node forwards nothing → downstream skips cascade.
- User code that raises/times out/returns non-dict becomes a node `error`, never a server crash.

## Commands
- Backend tests: `cd backend && pytest`
- Backend dev: `uvicorn app.main:app --reload`
- Frontend dev: `cd frontend && npm run dev`

## When changing the engine
Use plan mode. Re-run `pytest` — the suite encodes the brief's semantics (pass/fail branch, error isolation, timeout, cycle detection). Never weaken those assertions to make a change pass.
