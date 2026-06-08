"""Engine tests covering the brief's core semantics."""
from app.engine import run_workflow, topological_order
from app.models import Edge, Node, NodeData, Workflow

ROUTER_CODE = """
def execute(inputs):
    data = inputs.get("data", {})
    if data.get("score", 0) > 50:
        return {"pass": data, "fail": None}
    return {"pass": None, "fail": data}
"""

PASS_CODE = 'def execute(inputs):\n    print("ran A")\n    return {"message": "Passed!"}'
FAIL_CODE = 'def execute(inputs):\n    return {"message": "Failed!"}'


def _starter(score: int) -> Workflow:
    return Workflow(
        id="wf-test",
        name="starter",
        nodes=[
            Node(id="t", type="trigger", data=NodeData(label="Trigger", outputs=["data"],
                                                       trigger_payload={"score": score})),
            Node(id="r", type="code", data=NodeData(label="Router", code=ROUTER_CODE,
                                                    inputs=["data"], outputs=["pass", "fail"])),
            Node(id="a", type="code", data=NodeData(label="Output A", code=PASS_CODE,
                                                   inputs=["in"], outputs=["message"])),
            Node(id="b", type="code", data=NodeData(label="Output B", code=FAIL_CODE,
                                                   inputs=["in"], outputs=["message"])),
        ],
        edges=[
            Edge(id="e1", source="t", sourceHandle="data", target="r", targetHandle="data"),
            Edge(id="e2", source="r", sourceHandle="pass", target="a", targetHandle="in"),
            Edge(id="e3", source="r", sourceHandle="fail", target="b", targetHandle="in"),
        ],
    )


def _by_id(results):
    return {r.node_id: r for r in results}


def test_pass_branch_runs_fail_branch_skipped():
    results = _by_id(run_workflow(_starter(score=75)))
    assert results["t"].status == "success"
    assert results["r"].status == "success"
    assert results["a"].status == "success"          # pass branch fired -> green
    assert results["b"].status == "skipped"          # fail was None -> not triggered -> grey
    assert results["a"].output == {"message": "Passed!"}
    assert results["a"].logs and "ran A" in results["a"].logs  # user prints captured, not lost


def test_branch_flips_when_condition_changes():
    results = _by_id(run_workflow(_starter(score=10)))
    assert results["a"].status == "skipped"
    assert results["b"].status == "success"


def test_node_error_is_isolated_and_cascades():
    wf = Workflow(
        id="wf-err",
        nodes=[
            Node(id="t", type="trigger", data=NodeData(outputs=["data"], trigger_payload={})),
            Node(id="boom", type="code",
                 data=NodeData(code='def execute(i):\n    raise ValueError("boom")',
                               inputs=["data"], outputs=["out"])),
            Node(id="down", type="code",
                 data=NodeData(code='def execute(i):\n    return {"x": 1}',
                               inputs=["out"], outputs=["x"])),
        ],
        edges=[
            Edge(id="e1", source="t", sourceHandle="data", target="boom", targetHandle="data"),
            Edge(id="e2", source="boom", sourceHandle="out", target="down", targetHandle="out"),
        ],
    )
    results = _by_id(run_workflow(wf))
    assert results["boom"].status == "error"
    assert "boom" in results["boom"].stderr
    assert results["down"].status == "skipped"       # never crashes the run


def test_timeout_is_caught():
    wf = Workflow(
        id="wf-timeout",
        nodes=[
            Node(id="t", type="trigger", data=NodeData(outputs=["data"], trigger_payload={})),
            Node(id="loop", type="code",
                 data=NodeData(code="def execute(i):\n    while True:\n        pass",
                               inputs=["data"], outputs=["out"])),
        ],
        edges=[Edge(id="e1", source="t", sourceHandle="data", target="loop", targetHandle="data")],
    )
    results = _by_id(run_workflow(wf, timeout=2))
    assert results["loop"].status == "error"


def test_cycle_detection():
    wf = Workflow(
        id="wf-cycle",
        nodes=[
            Node(id="a", type="code", data=NodeData(inputs=["in"], outputs=["out"])),
            Node(id="b", type="code", data=NodeData(inputs=["in"], outputs=["out"])),
        ],
        edges=[
            Edge(id="e1", source="a", sourceHandle="out", target="b", targetHandle="in"),
            Edge(id="e2", source="b", sourceHandle="out", target="a", targetHandle="in"),
        ],
    )
    try:
        topological_order(wf.nodes, wf.edges)
        assert False, "expected a cycle error"
    except ValueError as exc:
        assert "cycle" in str(exc).lower()
