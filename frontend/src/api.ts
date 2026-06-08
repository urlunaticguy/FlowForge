import type { Edge } from "@xyflow/react";
import type { FlowNode, RunReport } from "./types";

const BASE = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

export interface WorkflowPayload {
  id: string;
  name: string;
  nodes: Array<{ id: string; type: string; position: { x: number; y: number }; data: Record<string, unknown> }>;
  edges: Array<{ id: string; source: string; sourceHandle: string; target: string; targetHandle: string }>;
}

// Strip React Flow's runtime fields (selected, dragging, measured, status) so the
// backend receives exactly its Pydantic shape.
export function serializeWorkflow(id: string, name: string, nodes: FlowNode[], edges: Edge[]): WorkflowPayload {
  return {
    id,
    name,
    nodes: nodes.map((n) => ({
      id: n.id,
      type: n.type ?? "code",
      position: { x: n.position.x, y: n.position.y },
      data: {
        label: n.data.label,
        code: n.data.code,
        inputs: n.data.inputs,
        outputs: n.data.outputs,
        trigger_payload: n.data.trigger_payload ?? null,
      },
    })),
    edges: edges.map((e) => ({
      id: e.id,
      source: e.source,
      sourceHandle: e.sourceHandle ?? "",
      target: e.target,
      targetHandle: e.targetHandle ?? "",
    })),
  };
}

async function asJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const detail = await res.json().catch(() => ({}));
    throw new Error((detail as { detail?: string }).detail ?? `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export async function saveWorkflow(payload: WorkflowPayload): Promise<WorkflowPayload> {
  return asJson(
    await fetch(`${BASE}/api/workflows`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
  );
}

export async function runWorkflow(id: string): Promise<RunReport> {
  return asJson(await fetch(`${BASE}/api/workflows/${id}/run`, { method: "POST" }));
}
