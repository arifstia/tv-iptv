#!/usr/bin/env python3
"""Reload the running TV app and capture its startup console + optional screenshot.

Usage:
  python3 tools/tv-reload.py --port 46791 [--seconds 6] [--shot out.png]
"""
import argparse
import base64
import json
import time

import websocket


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--host", default="192.168.1.5")
    ap.add_argument("--port", type=int, required=True)
    ap.add_argument("--seconds", type=float, default=6)
    ap.add_argument("--shot")
    args = ap.parse_args()

    import urllib.request

    with urllib.request.urlopen(f"http://{args.host}:{args.port}/json", timeout=10) as r:
        pages = [t for t in json.load(r) if t.get("type") == "page"]
    ws = websocket.create_connection(pages[0]["webSocketDebuggerUrl"], timeout=30)
    mid = 0

    def send(method, params=None):
        nonlocal mid
        mid += 1
        ws.send(json.dumps({"id": mid, "method": method, "params": params or {}}))

    send("Runtime.enable")
    send("Log.enable")
    send("Page.enable")
    send("Page.reload", {"ignoreCache": True})

    ws.settimeout(0.5)
    end = time.time() + args.seconds
    errors = 0
    while time.time() < end:
        try:
            msg = json.loads(ws.recv())
        except Exception:
            continue
        method = msg.get("method")
        if method == "Runtime.consoleAPICalled":
            p = msg["params"]
            text = " ".join(
                str(a.get("value", a.get("description", ""))) for a in p.get("args", [])
            )
            print(f"[{p.get('type')}] {text}")
        elif method == "Runtime.exceptionThrown":
            errors += 1
            d = msg["params"]["exceptionDetails"]
            print(f"[EXCEPTION] {d.get('text')} {d.get('exception', {}).get('description', '')}")
        elif method == "Log.entryAdded":
            e = msg["params"]["entry"]
            if e.get("level") in ("error", "warning"):
                print(f"[{e['level']}] {e.get('text')} {e.get('url', '')}")

    if args.shot:
        send("Page.captureScreenshot", {"format": "png"})
        deadline = time.time() + 15
        while time.time() < deadline:
            try:
                msg = json.loads(ws.recv())
            except Exception:
                continue
            if msg.get("id") == mid and "result" in msg:
                data = msg["result"].get("data")
                if data:
                    with open(args.shot, "wb") as fh:
                        fh.write(base64.b64decode(data))
                    print("SHOT", args.shot)
                break
    ws.close()
    print(f"EXCEPTIONS {errors}")


if __name__ == "__main__":
    main()
