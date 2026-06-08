"""FastAPI application: the REST surface for FlowForge."""
from datetime import datetime, timezone

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from .db import init_db
from .engine import run_workflow
from .models import RunReport, Workflow
from . import store

app = FastAPI(title="FlowForge", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def _startup() -> None:
    init_db()


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}


@app.post("/api/workflows", response_model=Workflow)
def create_workflow(workflow: Workflow) -> Workflow:
    return store.save_workflow(workflow)


@app.get("/api/workflows/{workflow_id}", response_model=Workflow)
def read_workflow(workflow_id: str) -> Workflow:
    workflow = store.get_workflow(workflow_id)
    if workflow is None:
        raise HTTPException(status_code=404, detail="Workflow not found")
    return workflow


@app.post("/api/workflows/{workflow_id}/run", response_model=RunReport)
def run(workflow_id: str) -> RunReport:
    workflow = store.get_workflow(workflow_id)
    if workflow is None:
        raise HTTPException(status_code=404, detail="Workflow not found")

    started = datetime.now(timezone.utc)
    try:
        results = run_workflow(workflow)
    except ValueError as exc:  # cycle or invalid graph
        raise HTTPException(status_code=400, detail=str(exc))
    finished = datetime.now(timezone.utc)

    overall = "error" if any(r.status == "error" for r in results) else "success"
    report = RunReport(
        workflow_id=workflow_id,
        status=overall,
        results=results,
        started_at=started,
        finished_at=finished,
    )
    store.save_run(report)
    return report


@app.get("/api/workflows/{workflow_id}/runs/{run_id}", response_model=RunReport)
def read_run(workflow_id: str, run_id: str) -> RunReport:
    report = store.get_run(run_id)
    if report is None or report.workflow_id != workflow_id:
        raise HTTPException(status_code=404, detail="Run not found")
    return report
