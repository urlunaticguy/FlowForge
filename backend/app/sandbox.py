"""Runs a single node's code in a separate OS process with a timeout.

This gives crash + resource isolation but is NOT a security sandbox.

This diagram is helpful to understand
Workflow Engine
      |
      |
      +--------------------+
                           |
                           v
                    run_in_sandbox()
                           |
                           |
                  Launch runner.py
                           |
                           v
                   Child Process
                           |
                  Execute user code
                           |
          +----------------+---------------+
          |                                |
       Success                          Error
          |                                |
          v                                v
      JSON result                 JSON error
          |                                |
          +---------------+----------------+
                          |
                          v
                  run_in_sandbox()
                          |
                          v
                  Workflow Engine
"""

import json
import os
import subprocess
import sys
import time

try:
    import resource  # Unix only
    _HAS_RESOURCE = True
except ImportError:  # pragma: no cover - Windows
    _HAS_RESOURCE = False

_RUNNER = os.path.join(os.path.dirname(__file__), "runner.py")


def _apply_limits(cpu_seconds: int):
    def _limits():
        # Cap CPU seconds so a busy loop is killed even if it produces no I/O.
        resource.setrlimit(resource.RLIMIT_CPU, (cpu_seconds, cpu_seconds))
    return _limits


def run_in_sandbox(code: str, inputs: dict, timeout: int = 5):
    """Returns (output, status, logs, stderr, duration_ms)."""
    started = time.perf_counter()
    try:
        proc = subprocess.run(
            [sys.executable, _RUNNER],
            input=json.dumps({"code": code, "inputs": inputs}),
            capture_output=True,
            text=True,
            timeout=timeout,
            preexec_fn=_apply_limits(timeout + 1) if _HAS_RESOURCE else None,
        )
    except subprocess.TimeoutExpired:
        dur = (time.perf_counter() - started) * 1000
        return None, "error", None, f"Timed out after {timeout}s", dur

    dur = (time.perf_counter() - started) * 1000

    if proc.returncode != 0:
        msg = (proc.stderr or "").strip() or f"Process exited with code {proc.returncode}"
        return None, "error", None, msg[:4000], dur

    try:
        envelope = json.loads(proc.stdout)
    except (json.JSONDecodeError, ValueError):
        return None, "error", None, "Node produced unparseable output", dur

    if not envelope.get("ok"):
        return None, "error", None, str(envelope.get("error", "Unknown error"))[:4000], dur

    logs = envelope.get("stdout") or None
    return envelope.get("result", {}), "success", logs, None, dur
