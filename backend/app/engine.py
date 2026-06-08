"""
Workflow Execution Engine
Rule 1 - Kahn's Algorithm - Running nodes in correct order, so we need to confirm the Topological order first
Rule 2 - Join / Barrier - Any node which is dependent on other nodes as input, will fire only when all of them comes back properly
Rule 3 - None / missing output - all dependent edges will be skipped downstream if something outputs None 
"""

from collections import defaultdict, deque

from .models import NodeRunResult, Workflow
from .sandbox import run_in_sandbox


def topological_order(nodes, edges) -> list[str]:
    """Kahn's algorithm. Returns node ids in dependency order; raises on a cycle."""
    indegree = {n.id: 0 for n in nodes}
    successors = defaultdict(list)
    for e in edges:
        if e.source in indegree and e.target in indegree:
            successors[e.source].append(e.target)
            indegree[e.target] += 1

    queue = deque(nid for nid, d in indegree.items() if d == 0)  # nodes with no inputs (triggers)
    order: list[str] = []
    while queue:
        nid = queue.popleft()
        order.append(nid)
        for nxt in successors[nid]:
            indegree[nxt] -= 1
            if indegree[nxt] == 0:
                queue.append(nxt)

    if len(order) != len(nodes):
        raise ValueError("Workflow contains a cycle")
    return order


def run_workflow(workflow: Workflow, timeout: int = 5) -> list[NodeRunResult]:
    nodes = {n.id: n for n in workflow.nodes}
    order = topological_order(workflow.nodes, workflow.edges)

    incoming = defaultdict(list)   # target_id -> [(target_handle, source_id, source_handle)]
    outgoing = defaultdict(list)   # (source_id, source_handle) -> [(target_id, target_handle)]
    for e in workflow.edges:
        incoming[e.target].append((e.targetHandle, e.source, e.sourceHandle))
        outgoing[(e.source, e.sourceHandle)].append((e.target, e.targetHandle))

    inbox = defaultdict(dict)      # node_id -> {input_handle: value}  (only fired edges land here)
    fired = defaultdict(set)       # node_id -> set of input handles that received a value
    results: list[NodeRunResult] = []

    for nid in order:
        node = nodes[nid]
        required = {handle for (handle, _, _) in incoming[nid]}

        # JOIN / BARRIER + SKIP: a node with unfilled required inputs is skipped.
        if required and not required.issubset(fired[nid]):
            results.append(NodeRunResult(node_id=nid, status="skipped"))
            continue  # produces nothing -> downstream edges never fire -> they skip too

        if node.type == "trigger":
            declared = node.data.outputs or ["data"]
            payload = node.data.trigger_payload if node.data.trigger_payload is not None else {}
            output = {declared[0]: payload}
            status, logs, stderr, duration = "success", None, None, 0.0
        else:
            declared = node.data.outputs
            output, status, logs, stderr, duration = run_in_sandbox(
                node.data.code, dict(inbox[nid]), timeout
            )

        results.append(
            NodeRunResult(
                node_id=nid,
                status=status,
                output=output,
                logs=logs,
                stderr=stderr,
                duration_ms=round(duration, 2),
            )
        )

        # PROPAGATE: forward only declared outputs whose value is not None.
        if status == "success" and isinstance(output, dict):
            for out_name in declared:
                value = output.get(out_name)
                if value is None:
                    continue  # branch not triggered
                for (target_id, target_handle) in outgoing[(nid, out_name)]:
                    inbox[target_id][target_handle] = value
                    fired[target_id].add(target_handle)

    return results
