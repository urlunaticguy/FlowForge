import Editor from "@monaco-editor/react";
import { useStore } from "../store";
import type { NodeRunResult } from "../types";

function csvToList(value: string): string[] {
  return value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

const STATUS_STYLE: Record<string, { bg: string; fg: string }> = {
  success: { bg: "#dcfce7", fg: "#166534" },
  error: { bg: "#fee2e2", fg: "#991b1b" },
  skipped: { bg: "#f1f5f9", fg: "#475569" },
};

function ResultView({ result }: { result: NodeRunResult }) {
  const s = STATUS_STYLE[result.status] ?? STATUS_STYLE.skipped;
  return (
    <div style={{ marginTop: 12 }}>
      <h4>Last run</h4>
      <span className="pill" style={{ background: s.bg, color: s.fg }}>
        {result.status} · {result.duration_ms} ms
      </span>
      {result.output != null && (
        <>
          <label>Output</label>
          <pre className="code-block">{JSON.stringify(result.output, null, 2)}</pre>
        </>
      )}
      {result.logs && (
        <>
          <label>Logs (stdout)</label>
          <pre className="code-block">{result.logs}</pre>
        </>
      )}
      {result.stderr && (
        <>
          <label>Error</label>
          <pre className="code-block error">{result.stderr}</pre>
        </>
      )}
    </div>
  );
}

export function NodePanel() {
  const { nodes, selectedId, updateNodeData, runResults } = useStore();
  const node = nodes.find((n) => n.id === selectedId);

  if (!node) {
    return (
      <aside className="panel">
        <p className="hint">Select a node to configure it.</p>
      </aside>
    );
  }

  const isTrigger = node.type === "trigger";
  const result = runResults[node.id];

  return (
    <aside className="panel">
      <h3>{isTrigger ? "Trigger node" : "Code node"}</h3>

      <label>Name</label>
      <input
        className="input"
        value={node.data.label}
        onChange={(e) => updateNodeData(node.id, { label: e.target.value })}
      />

      {isTrigger ? (
        <>
          <label>Output name</label>
          <input
            className="input"
            value={node.data.outputs.join(", ")}
            onChange={(e) => updateNodeData(node.id, { outputs: csvToList(e.target.value) })}
          />
          <label>Payload (JSON)</label>
          <textarea
            key={node.id}
            className="input mono"
            rows={5}
            defaultValue={JSON.stringify(node.data.trigger_payload ?? {}, null, 2)}
            onBlur={(e) => {
              try {
                updateNodeData(node.id, { trigger_payload: JSON.parse(e.target.value) });
              } catch {
                // ignore invalid JSON until it parses
              }
            }}
          />
          <p className="hint">Emitted on the output handle when the workflow runs.</p>
        </>
      ) : (
        <>
          <label>Inputs (comma separated)</label>
          <input
            className="input"
            value={node.data.inputs.join(", ")}
            onChange={(e) => updateNodeData(node.id, { inputs: csvToList(e.target.value) })}
          />
          <label>Outputs (comma separated)</label>
          <input
            className="input"
            value={node.data.outputs.join(", ")}
            onChange={(e) => updateNodeData(node.id, { outputs: csvToList(e.target.value) })}
          />
          <label>Python code</label>
          <div className="editor-wrap">
            <Editor
              height="260px"
              defaultLanguage="python"
              value={node.data.code}
              onChange={(v) => updateNodeData(node.id, { code: v ?? "" })}
              options={{ minimap: { enabled: false }, fontSize: 13, scrollBeyondLastLine: false }}
            />
          </div>
          <p className="hint">Return a dict. Keys matching output names are forwarded; a None value skips that branch.</p>
        </>
      )}

      {result && <ResultView result={result} />}
    </aside>
  );
}
