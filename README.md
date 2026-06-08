# FlowForge — a mini workflow automation engine

Compose workflows as directed graphs of Python-code nodes on a drag-and-drop canvas, then execute them on the backend. Each node runs user-written Python in a sandboxed subprocess, supports multiple named inputs/outputs, and routes data conditionally — return `None` for an output and that branch doesn't fire.

Inspired by n8n/Zapier. Built as a senior full-stack exercise: the focus is architecture, clean code, and pragmatic tradeoffs under a time budget — not production hardening.

---

## Setup & run

### Option A — Docker (one command)

```bash
docker-compose up --build
```

- Frontend: http://localhost:5173
- Backend docs (Swagger): http://localhost:8000/docs

### Option B — two terminals

```bash
# terminal 1 — backend
cd backend
python -m venv .venv && source .venv/bin/activate    # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload

# terminal 2 — frontend
cd frontend
npm install
npm run dev
```

### Try it

1. Open the app → click **Load sample** (builds the brief's starter scenario).
2. Click **▶ Run**.
3. **Output A** turns green (the `pass` branch fired); **Output B** turns gray (skipped, because the router returned `None` for `fail`). Select any node to see its output, captured logs, errors, and duration.

### Run the tests

```bash
cd backend
pytest
```

---

## Architecture overview

FlowForge is two cooperating apps.

The **frontend** (React + TypeScript + React Flow v12) is the editor: add Trigger/Code nodes, wire named output→input handles, edit each node's Python and declared I/O in a Monaco side panel, and persist or run the graph. Global canvas state lives in a Zustand store.

The **backend** (FastAPI + Pydantic v2) stores workflows in SQLite via SQLAlchemy and exposes a small REST surface. On run, the engine resolves the graph into a topological order (Kahn's algorithm, with cycle detection), executes each node's Python in an isolated subprocess with a per-node timeout, propagates each node's returned dict along edges — treating a `None`/missing output as an un-fired branch — and returns a per-node run report. The frontend applies that report to color the nodes.

```
Canvas ──POST /api/workflows──▶ SQLite
   │
   └────POST /run──▶ engine: topo-sort ─▶ per node: subprocess(code, inputs)
                                          ─▶ propagate non-None outputs along edges
                                          ─▶ RunReport ──▶ frontend colours nodes
```

### API

| Method | Endpoint                            | Description                  |
| ------ | ----------------------------------- | ---------------------------- |
| POST   | `/api/workflows`                    | Create/save a workflow       |
| GET    | `/api/workflows/{id}`               | Load a workflow              |
| POST   | `/api/workflows/{id}/run`           | Execute, return a run report |
| GET    | `/api/workflows/{id}/runs/{run_id}` | Fetch a stored run report    |

### Execution semantics (the core)

- **Topological order** — every node runs after its dependencies. A cycle is rejected with `400`.
- **Join / barrier** — a node runs only once _all_ its connected input handles have received a value.
- **Conditional branching** — an output of `None` (or a missing key) does not fire its edge. A node that can't fill a required input is `skipped`, and a skipped/errored node forwards nothing, so the skip cascades downstream.
- **Isolation** — bad user code (exception, timeout, non-dict return) surfaces as that node's `error`; it never crashes the run.

### Data model

`Workflow { id, name, nodes[], edges[] }` · `Node { id, type, position, data }` · `NodeData { label, code, inputs[], outputs[], trigger_payload? }` · `Edge { id, source, sourceHandle, target, targetHandle }` · `RunReport { run_id, status, results[] }` · `NodeRunResult { node_id, status, output, logs, stderr, duration_ms }`. The Pydantic models deliberately mirror React Flow's node/edge shape, so saving is just `POST`-ing the canvas state — no translation layer.

---

## Key design decisions & tradeoffs

**Sandboxing — `subprocess` + `exec` with a timeout and a CPU rlimit.** This gives crash and resource isolation (the brief's hard requirement) and is simple enough to finish in budget. It is **not** a security sandbox: the child can still `import os`, touch the filesystem, and open sockets. The user's `stdout` is captured and returned as `logs` so `print()` can't corrupt the JSON result channel. A production version would run each node in a locked-down container (no network, read-only rootfs, non-root, cgroup CPU/memory limits, seccomp) or a microVM (Firecracker/gVisor); `RestrictedPython` is a lighter AST-level option that still doesn't stop syscalls. I documented the choice rather than half-building container isolation under time pressure.

**State management — Zustand.** The same `nodes`, `edges`, selected node, and run results are read and mutated from the canvas, the side panel, and the toolbar. Zustand is one shared store with no provider nesting or prop drilling, and React Flow's own examples use it, so the `onNodesChange`/`onEdgesChange` wiring is idiomatic. Context would re-render the whole tree on every drag; Redux would be boilerplate this scope doesn't justify.

**Persistence — SQLite + JSON columns via SQLAlchemy.** Nodes/edges/results are stored as JSON blobs on `workflows`/`runs` rows. Pragmatic for the exercise; a real system would normalise nodes and edges into their own tables for querying.

**Dynamic handles.** Custom nodes render one React Flow `Handle` per declared input/output and call `useUpdateNodeInternals` whenever the declared I/O changes, so edges stay attached to the correct handle positions.

**Topological order + a runtime "inbox".** Sorting once (Kahn) both detects cycles and guarantees that when a node is reached, all of its predecessors have resolved — so the join/skip decision is a simple subset check, no extra passes.

### What I built vs. deferred (time management)

Built the full spine end to end: data models, save/load, the execution engine (topological order + join/barrier + skip propagation), the subprocess sandbox with a per-node timeout, the React Flow canvas with custom dynamic-handle nodes, the Monaco config panel, run + colour-coded results, the starter branching scenario, and engine unit tests. Deliberately deferred the brief's non-goals — auth/multi-user, workflow versioning, real-time progress streaming, drag-to-reorder, heavy styling, and broad test coverage — to keep the architecture clean within the time budget.

## What I'd do with more time

- **Real sandbox** — run each node in a locked-down container or microVM (no network, read-only FS, non-root, cgroup CPU/memory limits) instead of a bare subprocess.
- **Run history & observability** — a runs list, re-run, and partial re-execution from a failed node, plus structured logs and metrics.
- **Richer graph semantics** — an explicit merge policy when multiple edges feed one input handle, and per-handle type hints validated before a run.
- **Live progress** — stream per-node status over WebSocket instead of returning the whole report at the end.
- **More tests** — API integration tests via FastAPI's `TestClient`, and frontend component/e2e tests covering the canvas and a full run.
- **Resilience** — retries/backoff for flaky nodes and graceful handling of large payloads.

## Project layout

```
backend/   FastAPI app — models, engine, sandbox, store; pytest suite
frontend/  React + React Flow + Zustand + Monaco
docker-compose.yml
```

Built agentically with Claude Code — the data models and conventions were captured in `CLAUDE.md`, the engine was designed in plan mode and reviewed diff-by-diff, and the engine tests were generated and then verified against the starter scenario.
