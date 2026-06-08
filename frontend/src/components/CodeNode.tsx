import { Handle, Position, useUpdateNodeInternals } from "@xyflow/react";
import type { NodeProps } from "@xyflow/react";
import { useEffect } from "react";
import type { FlowNode } from "../types";

const STATUS_COLOR: Record<string, string> = {
  success: "#16a34a",
  error: "#dc2626",
  skipped: "#9ca3af",
};

const ROW_H = 20;
const HEAD = 56;

export function CodeNode({ id, data, selected }: NodeProps<FlowNode>) {
  // Dynamic handles: when the declared inputs/outputs change, React Flow must
  // recompute handle geometry or edges attach to stale positions.
  const updateNodeInternals = useUpdateNodeInternals();
  useEffect(() => {
    updateNodeInternals(id);
  }, [id, data.inputs, data.outputs, updateNodeInternals]);

  const border = data.status ? STATUS_COLOR[data.status] : selected ? "#6366f1" : "#cbd5e1";
  const rows = Math.max(data.inputs.length, data.outputs.length, 1);
  const minHeight = HEAD + rows * ROW_H + 8;

  return (
    <div
      style={{
        border: `2px solid ${border}`,
        borderRadius: 8,
        background: "#fff",
        minWidth: 180,
        minHeight,
        fontSize: 12,
        position: "relative",
        boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
      }}
    >
      <div style={{ padding: "6px 10px", borderBottom: "1px solid #eee", fontWeight: 500 }}>
        {data.label || "Code node"}
      </div>
      <div style={{ padding: "6px 10px", color: "#94a3b8", fontFamily: "monospace", fontSize: 11 }}>
        execute(inputs)
      </div>

      {data.inputs.map((name, i) => (
        <div key={`in-${name}`}>
          <Handle
            type="target"
            position={Position.Left}
            id={name}
            style={{ top: HEAD + i * ROW_H, width: 9, height: 9, background: "#64748b" }}
          />
          <span
            style={{ position: "absolute", left: 10, top: HEAD + i * ROW_H - 8, fontSize: 10, color: "#64748b" }}
          >
            {name}
          </span>
        </div>
      ))}

      {data.outputs.map((name, i) => (
        <div key={`out-${name}`}>
          <Handle
            type="source"
            position={Position.Right}
            id={name}
            style={{ top: HEAD + i * ROW_H, width: 9, height: 9, background: "#6366f1" }}
          />
          <span
            style={{ position: "absolute", right: 10, top: HEAD + i * ROW_H - 8, fontSize: 10, color: "#6366f1" }}
          >
            {name}
          </span>
        </div>
      ))}
    </div>
  );
}
