"""Thin persistence layer between the API and the database."""
from .db import RunRow, SessionLocal, WorkflowRow
from .models import RunReport, Workflow


def save_workflow(workflow: Workflow) -> Workflow:
    with SessionLocal() as session:
        row = session.get(WorkflowRow, workflow.id)
        if row is None:
            row = WorkflowRow(id=workflow.id)
            session.add(row)
        row.name = workflow.name
        row.nodes = [n.model_dump() for n in workflow.nodes]
        row.edges = [e.model_dump() for e in workflow.edges]
        session.commit()
    return workflow


def get_workflow(workflow_id: str) -> Workflow | None:
    with SessionLocal() as session:
        row = session.get(WorkflowRow, workflow_id)
        if row is None:
            return None
        return Workflow(id=row.id, name=row.name, nodes=row.nodes, edges=row.edges)


def save_run(report: RunReport) -> None:
    with SessionLocal() as session:
        session.add(
            RunRow(
                run_id=report.run_id,
                workflow_id=report.workflow_id,
                report=report.model_dump(mode="json"),
            )
        )
        session.commit()


def get_run(run_id: str) -> RunReport | None:
    with SessionLocal() as session:
        row = session.get(RunRow, run_id)
        if row is None:
            return None
        return RunReport(**row.report)
