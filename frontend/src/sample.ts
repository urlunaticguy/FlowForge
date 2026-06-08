import type { Edge } from "@xyflow/react";
import type { FlowNode } from "./types";

// The brief's starter scenario, prebuilt so the app is demoable in one click.
const ROUTER_CODE = `def execute(inputs):
    data = inputs.get("data", {})
    if data.get("score", 0) > 50:
        return {"pass": data, "fail": None}
    return {"pass": None, "fail": data}
`;

const OUTPUT_A_CODE = `def execute(inputs):
    return {"message": "Passed!"}
`;

const OUTPUT_B_CODE = `def execute(inputs):
    return {"message": "Failed!"}
`;

export function sampleGraph(): { nodes: FlowNode[]; edges: Edge[] } {
  const nodes: FlowNode[] = [
    {
      id: "trigger-1",
      type: "trigger",
      position: { x: 0, y: 140 },
      data: { label: "Trigger", code: "", inputs: [], outputs: ["data"], trigger_payload: { score: 75 } },
    },
    {
      id: "router-1",
      type: "code",
      position: { x: 280, y: 140 },
      data: { label: "Router", code: ROUTER_CODE, inputs: ["data"], outputs: ["pass", "fail"] },
    },
    {
      id: "output-a",
      type: "code",
      position: { x: 600, y: 40 },
      data: { label: "Output A", code: OUTPUT_A_CODE, inputs: ["in"], outputs: ["message"] },
    },
    {
      id: "output-b",
      type: "code",
      position: { x: 600, y: 260 },
      data: { label: "Output B", code: OUTPUT_B_CODE, inputs: ["in"], outputs: ["message"] },
    },
  ];

  const edges: Edge[] = [
    { id: "e1", source: "trigger-1", sourceHandle: "data", target: "router-1", targetHandle: "data" },
    { id: "e2", source: "router-1", sourceHandle: "pass", target: "output-a", targetHandle: "in" },
    { id: "e3", source: "router-1", sourceHandle: "fail", target: "output-b", targetHandle: "in" },
  ];

  return { nodes, edges };
}
