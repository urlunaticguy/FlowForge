import { Background, Controls, MiniMap, ReactFlow } from "@xyflow/react";
import { useMemo } from "react";
import { useStore } from "../store";
import { CodeNode } from "./CodeNode";
import { TriggerNode } from "./TriggerNode";

export function Canvas() {
  const { nodes, edges, onNodesChange, onEdgesChange, onConnect, setSelected } = useStore();

  // nodeTypes must be stable, or React Flow warns and re-renders every frame.
  const nodeTypes = useMemo(() => ({ code: CodeNode, trigger: TriggerNode }), []);

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      defaultEdgeOptions={{ type: "smoothstep", animated: true }}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onConnect={onConnect}
      onNodeClick={(_, node) => setSelected(node.id)}
      onPaneClick={() => setSelected(null)}
      fitView
      proOptions={{ hideAttribution: false }}
      deleteKeyCode={["Backspace", "Delete"]}
    >
      <Background gap={18} size={1.5} color="#d8dce6" />
      <Controls />
      <MiniMap pannable zoomable nodeStrokeWidth={2} nodeColor={(n) => (n.type === "trigger" ? "#f59e0b" : "#6366f1")} />
    </ReactFlow>
  );
}
