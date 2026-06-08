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
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onConnect={onConnect}
      onNodeClick={(_, node) => setSelected(node.id)}
      onPaneClick={() => setSelected(null)}
      fitView
      deleteKeyCode={["Backspace", "Delete"]}
    >
      <Background />
      <Controls />
      <MiniMap pannable zoomable />
    </ReactFlow>
  );
}
