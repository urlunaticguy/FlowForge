import { ReactFlowProvider } from "@xyflow/react";
import { useState } from "react";
import { runWorkflow, saveWorkflow, serializeWorkflow } from "./api";
import { Canvas } from "./components/Canvas";
import { NodePanel } from "./components/NodePanel";
import { Sidebar } from "./components/Sidebar";
import { useStore } from "./store";

export default function App() {
  const { workflowId, name, nodes, edges, setName, applyRun, clearRunStatus } = useStore();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSaveAndRun() {
    setBusy(true);
    setMessage(null);
    clearRunStatus();
    try {
      const payload = serializeWorkflow(workflowId, name, nodes, edges);
      await saveWorkflow(payload);
      const report = await runWorkflow(workflowId);
      applyRun(report);
      const skipped = report.results.filter((r) => r.status === "skipped").length;
      const errored = report.results.filter((r) => r.status === "error").length;
      setMessage(`Run ${report.status} - ${report.results.length} nodes, ${skipped} skipped, ${errored} errored`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Run failed");
    } finally {
      setBusy(false);
    }
  }

  async function handleSave() {
    setBusy(true);
    setMessage(null);
    try {
      await saveWorkflow(serializeWorkflow(workflowId, name, nodes, edges));
      setMessage("Saved");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ReactFlowProvider>
      <div className="app">
        <header className="toolbar">
          <span className="brand">
            <span className="brand-mark">FF</span>
            FlowForge
          </span>
          <input
            className="input name-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-label="Workflow name"
          />
          <div className="spacer" />
          {message && <span className="status-msg">{message}</span>}
          <button className="btn" onClick={handleSave} disabled={busy}>
            Save
          </button>
          <button className="btn btn-primary" onClick={handleSaveAndRun} disabled={busy}>
            {busy ? "Running..." : "Run"}
          </button>
        </header>

        <div className="body">
          <Sidebar />
          <main className="canvas-wrap">
            <Canvas />
          </main>
          <NodePanel />
        </div>
      </div>
    </ReactFlowProvider>
  );
}
