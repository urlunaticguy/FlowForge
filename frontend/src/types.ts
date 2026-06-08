import type { Node } from "@xyflow/react";

export type NodeKind = "trigger" | "code";
export type RunStatus = "success" | "error" | "skipped";

// Node payload. The index signature satisfies React Flow's Record constraint.
export interface FlowNodeData {
  label: string;
  code: string;
  inputs: string[];
  outputs: string[];
  trigger_payload?: Record<string, unknown> | null;
  status?: RunStatus | null;
  [key: string]: unknown;
}

export type FlowNode = Node<FlowNodeData, NodeKind>;

export interface NodeRunResult {
  node_id: string;
  status: RunStatus;
  output?: Record<string, unknown> | null;
  logs?: string | null;
  stderr?: string | null;
  duration_ms: number;
}

export interface RunReport {
  run_id: string;
  workflow_id: string;
  status: "success" | "error";
  results: NodeRunResult[];
  started_at: string;
  finished_at: string;
}
