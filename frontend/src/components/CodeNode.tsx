import { Handle, Position, useUpdateNodeInternals } from "@xyflow/react";
import type { NodeProps } from "@xyflow/react";
import { useEffect } from "react";
import type { FlowNode } from "../types";

const ROW_H = 20;
const HEAD = 56;

export function CodeNode({ id, data, selected }: NodeProps<FlowNode>) {
  // Dynamic handles: when the declared inputs/outputs change, React Flow must
  // recompute handle geometry or edges attach to stale positions.
  const updateNodeInternals = useUpdateNodeInternals();
  useEffect(() => {
    updateNodeInternals(id);
  }, [id, data.inputs, data.outputs, updateNodeInternals]);

  const rows = Math.max(data.inputs.length, data.outputs.length, 1);
  const minHeight = HEAD + rows * ROW_H + 10;
  const stateClass = data.status ? `is-${data.status}` : selected ? "is-selected" : "";

  return (
    <div className={`ff-node ${stateClass}`} style={{ minWidth: 184, minHeight }}>
      <div className="ff-node__head">
        <span className="ff-node__chip chip-code">code</span>
        <span className="ff-node__title">{data.label || "Code node"}</span>
      </div>
      <div className="ff-node__sub">execute(inputs)</div>

      {data.inputs.map((name, i) => (
        <span key={`in-${name}`}>
          <Handle type="target" position={Position.Left} id={name} style={{ top: HEAD + i * ROW_H }} />
          <span className="ff-node__io ff-node__io-in" style={{ top: HEAD + i * ROW_H - 7 }}>
            {name}
          </span>
        </span>
      ))}

      {data.outputs.map((name, i) => (
        <span key={`out-${name}`}>
          <Handle type="source" position={Position.Right} id={name} style={{ top: HEAD + i * ROW_H }} />
          <span className="ff-node__io ff-node__io-out" style={{ top: HEAD + i * ROW_H - 7 }}>
            {name}
          </span>
        </span>
      ))}
    </div>
  );
}
