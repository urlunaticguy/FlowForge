import { useStore } from "../store";

export function Sidebar() {
  const { addNode, loadSample, clearCanvas } = useStore();

  return (
    <aside className="sidebar">
      <h3>Nodes</h3>
      <button className="btn" onClick={() => addNode("trigger")}>
        <span className="dot dot-trigger" /> Trigger node
      </button>
      <button className="btn" onClick={() => addNode("code")}>
        <span className="dot dot-code" /> Code node
      </button>

      <h3 style={{ marginTop: 20 }}>Workflow</h3>
      <button className="btn" onClick={loadSample}>
        Load sample
      </button>
      <button className="btn btn-ghost" onClick={clearCanvas}>
        Clear canvas
      </button>

      <p className="hint">
        Drag from an output handle (right) to an input handle (left) to connect nodes. Select a node to edit it. Press
        Delete to remove the selected node or edge.
      </p>
    </aside>
  );
}
