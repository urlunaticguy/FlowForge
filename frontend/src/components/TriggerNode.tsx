import { Handle, Position, useUpdateNodeInternals } from "@xyflow/react";
import type { NodeProps } from "@xyflow/react";
import { useEffect } from "react";
import type { FlowNode } from "../types";

const STATUS_COLOR: Record<string, string> = {
  success: "#16a34a",
  error: "#dc2626",
  skipped: "#9ca3af",
};

export function TriggerNode({ id, data, selected }: NodeProps<FlowNode>) {
  const updateNodeInternals = useUpdateNodeInternals();
  const out = data.outputs[0] ?? "data";
  useEffect(() => {
    updateNodeInternals(id);
  }, [id, out, updateNodeInternals]);

  const border = data.status ? STATUS_COLOR[data.status] : selected ? "#6366f1" : "#cbd5e1";

  return (
    <div
      style={{
        border: `2px solid ${border}`,
        borderRadius: 8,
        background: "#f8fafc",
        minWidth: 170,
        fontSize: 12,
        position: "relative",
        boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
      }}
    >
      <div style={{ padding: "6px 10px", borderBottom: "1px solid #e2e8f0", fontWeight: 500 }}>
        ⚡ {data.label || "Trigger"}
      </div>
      <div style={{ padding: "8px 10px", color: "#475569", fontFamily: "monospace", fontSize: 11, wordBreak: "break-all" }}>
        {JSON.stringify(data.trigger_payload ?? {})}
      </div>
      <Handle
        type="source"
        position={Position.Right}
        id={out}
        style={{ top: 30, width: 9, height: 9, background: "#6366f1" }}
      />
      <span style={{ position: "absolute", right: 10, top: 22, fontSize: 10, color: "#6366f1" }}>{out}</span>
    </div>
  );
}
