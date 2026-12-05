#!/usr/bin/env python3
"""Run JavaScript inside the running TV app through the Tizen web inspector.

Usage:
  python3 tools/tv-eval.py "expression"
  python3 tools/tv-eval.py --file snippet.js
  python3 tools/tv-eval.py --port 46791 "expression"

The port comes from `sdb shell 0 debug <appid>`; when omitted the newest
inspector port is discovered from the TV (192.168.1.5) if --host is given.
"""
import argparse
import json
import sys
import time

import websocket

DEFAULT_HOST = "192.168.1.5"


def discover(host, port=None):
    import urllib.request

    if port is None:
        raise SystemExit("--port needed (from: sdb shell 0 debug <appid>)")
    with urllib.request.urlopen(f"http://{host}:{port}/json", timeout=10) as resp:
        targets = json.load(resp)
    pages = [t for t in targets if t.get("type") == "page"]
    if not pages:
        raise SystemExit("no page target")
    return pages[0]["webSocketDebuggerUrl"]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("expression", nargs="?")
    ap.add_argument("--file")
    ap.add_argument("--host", default=DEFAULT_HOST)
    ap.add_argument("--port", type=int)
    ap.add_argument("--wait", type=float, default=0.8, help="seconds to collect console output")
    args = ap.parse_args()

    expr = args.expression
    if args.file:
        with open(args.file, encoding="utf-8") as fh:
            expr = fh.read()
    if not expr:
        raise SystemExit("no expression")

    url = discover(args.host, args.port)
    ws = websocket.create_connection(url, timeout=30)
    msg_id = 0
    console = []

    def send(method, params=None, wait=True):
        nonlocal msg_id
        msg_id += 1
        ws.send(json.dumps({"id": msg_id, "method": method, "params": params or {}}))
        if not wait:
            return None
        deadline = time.time() + 20
        while time.time() < deadline:
            raw = ws.recv()
            msg = json.loads(raw)
            if msg.get("id") == msg_id:
                return msg
            if msg.get("method") == "Runtime.consoleAPICalled":
                args_ = [
                    a.get("value", a.get("description", ""))
                    for a in msg["params"].get("args", [])
                ]
                console.append(f"[{msg['params'].get('type')}] " + " ".join(map(str, args_)))
        raise SystemExit("timeout waiting for " + method)

    send("Runtime.enable")
    send("Log.enable")

    result = send(
        "Runtime.evaluate",
        {"expression": expr, "awaitPromise": True, "returnByValue": True},
    )
    end = time.time() + args.wait
    ws.settimeout(0.5)
    while time.time() < end:
        try:
            msg = json.loads(ws.recv())
        except Exception:
            continue
        if msg.get("method") == "Runtime.consoleAPICalled":
            a = [x.get("value", x.get("description", "")) for x in msg["params"].get("args", [])]
            console.append(f"[{msg['params'].get('type')}] " + " ".join(map(str, a)))
        elif msg.get("method") == "Log.entryAdded":
            e = msg["params"]["entry"]
            console.append(f"[{e.get('level')}] {e.get('text')}")

    print(json.dumps(result.get("result", {}).get("result", {}), ensure_ascii=False)[:4000])
    exc = result.get("result", {}).get("exceptionDetails")
    if exc:
        print("EXCEPTION:", json.dumps(exc)[:2000], file=sys.stderr)
    for line in console:
        print("CONSOLE", line)
    ws.close()


if __name__ == "__main__":
    main()
