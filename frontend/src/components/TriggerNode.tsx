import { Handle, Position, useUpdateNodeInternals } from "@xyflow/react";
import type { NodeProps } from "@xyflow/react";
import { useEffect } from "react";
import type { FlowNode } from "../types";

export function TriggerNode({ id, data, selected }: NodeProps<FlowNode>) {
  const updateNodeInternals = useUpdateNodeInternals();
  const out = data.outputs[0] ?? "data";
  useEffect(() => {
    updateNodeInternals(id);
  }, [id, out, updateNodeInternals]);

  const stateClass = data.status ? `is-${data.status}` : selected ? "is-selected" : "";

  return (
    <div className={`ff-node ff-node--trigger ${stateClass}`} style={{ minWidth: 178 }}>
      <div className="ff-node__head">
        <span className="ff-node__chip chip-trigger">trigger</span>
        <span className="ff-node__title">{data.label || "Trigger"}</span>
      </div>
      <div className="ff-node__sub" style={{ height: "auto", padding: "6px 11px", wordBreak: "break-all" }}>
        {JSON.stringify(data.trigger_payload ?? {})}
      </div>
      <Handle type="source" position={Position.Right} id={out} style={{ top: 30 }} />
      <span className="ff-node__io ff-node__io-out" style={{ top: 23 }}>
        {out}
      </span>
    </div>
  );
}
