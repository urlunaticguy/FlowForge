"""Child process entry point. Runs ONE node's user code in isolation.

Protocol: reads {"code", "inputs"} as JSON on stdin, defines and calls
execute(inputs), and writes a single JSON envelope to stdout:
  {"ok": true,  "result": <dict>, "stdout": <captured prints>}
  {"ok": false, "error": <traceback>}

User prints are captured so they never corrupt the result channel. A hard
failure (timeout / rlimit kill / segfault) produces no envelope; the parent
detects that via a non-zero return code or TimeoutExpired.
"""
import contextlib
import io
import json
import sys
import traceback


def main() -> None:
    payload = json.loads(sys.stdin.read())
    code = payload.get("code", "")
    inputs = payload.get("inputs", {})

    namespace: dict = {}
    buffer = io.StringIO()
    try:
        exec(code, namespace)
        if "execute" not in namespace or not callable(namespace["execute"]):
            raise NameError("node code must define a callable execute(inputs)")
        with contextlib.redirect_stdout(buffer):
            result = namespace["execute"](inputs)
        if result is None:
            result = {}
        if not isinstance(result, dict):
            raise TypeError(f"execute() must return a dict, got {type(result).__name__}")
        sys.stdout.write(json.dumps({"ok": True, "result": result, "stdout": buffer.getvalue()}))
    except Exception:
        sys.stdout.write(json.dumps({"ok": False, "error": traceback.format_exc()}))


if __name__ == "__main__":
    main()
