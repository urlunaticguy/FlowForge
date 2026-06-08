"""Pydantic v2 schemas. These are the single source of truth for the wire
format and they intentionally mirror React Flow's node/edge shape so the
frontend can round-trip canvas state with no translation layer."""
from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field

NodeType = Literal["trigger", "code"]
RunStatus = Literal["success", "error", "skipped"]


def _uuid() -> str:
    return str(uuid.uuid4())


class NodeData(BaseModel):
    label: str = "Node"
    code: str = ""                       # body of execute(inputs); unused for triggers
    inputs: list[str] = Field(default_factory=list)   # declared input handle names
    outputs: list[str] = Field(default_factory=list)  # declared output handle names
    trigger_payload: dict[str, Any] | None = None     # triggers only
    # populated by the frontend after a run so the node can colour itself
    status: RunStatus | None = None


class Node(BaseModel):
    id: str
    type: NodeType = "code"
    position: dict[str, float] = Field(default_factory=lambda: {"x": 0.0, "y": 0.0})
    data: NodeData = Field(default_factory=NodeData)


class Edge(BaseModel):
    id: str
    source: str
    sourceHandle: str
    target: str
    targetHandle: str


class Workflow(BaseModel):
    id: str = Field(default_factory=_uuid)
    name: str = "Untitled workflow"
    nodes: list[Node] = Field(default_factory=list)
    edges: list[Edge] = Field(default_factory=list)


class NodeRunResult(BaseModel):
    node_id: str
    status: RunStatus
    output: dict[str, Any] | None = None
    logs: str | None = None      # captured stdout from the user's code
    stderr: str | None = None    # traceback / error output
    duration_ms: float = 0.0


class RunReport(BaseModel):
    run_id: str = Field(default_factory=_uuid)
    workflow_id: str
    status: Literal["success", "error"] = "success"
    results: list[NodeRunResult] = Field(default_factory=list)
    started_at: datetime
    finished_at: datetime
