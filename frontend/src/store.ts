import { addEdge, applyEdgeChanges, applyNodeChanges } from "@xyflow/react";
import type { Connection, Edge, EdgeChange, NodeChange } from "@xyflow/react";
import { create } from "zustand";
import { sampleGraph } from "./sample";
import type { FlowNode, FlowNodeData, NodeKind, NodeRunResult, RunReport } from "./types";

const DEFAULT_CODE = `def execute(inputs):
    data = inputs.get("data", {})
    return {"result": data}
`;

function uuid(): string {
  return crypto.randomUUID();
}

interface FlowState {
  workflowId: string;
  name: string;
  nodes: FlowNode[];
  edges: Edge[];
  selectedId: string | null;
  runResults: Record<string, NodeRunResult>;

  setName: (name: string) => void;
  onNodesChange: (changes: NodeChange[]) => void;
  onEdgesChange: (changes: EdgeChange[]) => void;
  onConnect: (connection: Connection) => void;
  addNode: (kind: NodeKind) => void;
  updateNodeData: (id: string, patch: Partial<FlowNodeData>) => void;
  setSelected: (id: string | null) => void;
  loadSample: () => void;
  clearCanvas: () => void;
  applyRun: (report: RunReport) => void;
  clearRunStatus: () => void;
}

export const useStore = create<FlowState>((set, get) => ({
  workflowId: uuid(),
  name: "Untitled workflow",
  nodes: [],
  edges: [],
  selectedId: null,
  runResults: {},

  setName: (name) => set({ name }),

  onNodesChange: (changes) =>
    set({ nodes: applyNodeChanges(changes, get().nodes) as FlowNode[] }),

  onEdgesChange: (changes) => set({ edges: applyEdgeChanges(changes, get().edges) }),

  onConnect: (connection) => set({ edges: addEdge(connection, get().edges) }),

  addNode: (kind) => {
    const id = uuid();
    const data: FlowNodeData =
      kind === "trigger"
        ? { label: "Trigger", code: "", inputs: [], outputs: ["data"], trigger_payload: {} }
        : { label: "Code node", code: DEFAULT_CODE, inputs: ["data"], outputs: ["result"] };
    const node: FlowNode = {
      id,
      type: kind,
      position: { x: 120 + Math.random() * 160, y: 80 + Math.random() * 160 },
      data,
    };
    set({ nodes: [...get().nodes, node], selectedId: id });
  },

  updateNodeData: (id, patch) =>
    set({
      nodes: get().nodes.map((n) =>
        n.id === id ? { ...n, data: { ...n.data, ...patch } } : n
      ),
    }),

  setSelected: (selectedId) => set({ selectedId }),

  loadSample: () => {
    const { nodes, edges } = sampleGraph();
    set({ nodes, edges, name: "Starter scenario", runResults: {}, selectedId: null });
  },

  clearCanvas: () =>
    set({ nodes: [], edges: [], runResults: {}, selectedId: null, name: "Untitled workflow" }),

  applyRun: (report) => {
    const byId: Record<string, NodeRunResult> = {};
    report.results.forEach((r) => (byId[r.node_id] = r));
    set({
      runResults: byId,
      nodes: get().nodes.map((n) => ({
        ...n,
        data: { ...n.data, status: byId[n.id]?.status ?? null },
      })),
    });
  },

  clearRunStatus: () =>
    set({
      runResults: {},
      nodes: get().nodes.map((n) => ({ ...n, data: { ...n.data, status: null } })),
    }),
}));
