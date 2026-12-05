#!/usr/bin/env python3
"""Get a Samsung-issued author + distributor certificate for this TV.

The TV only installs packages whose distributor certificate lists its DUID,
so this walks the official flow used by Tizen Studio / Samsung Certificate
Manager:

  1. open a Samsung sign-in page in a browser on this device,
  2. Samsung redirects to http://localhost:4794/signin/callback,
  3. ask Samsung's developer CA for an author and a distributor certificate
     (distributor SAN = URN:tizen:deviceid=<TV DUID>),
  4. write tools/certs/author.p12 and tools/certs/distributor.p12.

Usage: python3 tools/samsung-cert.py --duid uuid:...
"""
import argparse
import asyncio
import os
import sys

from aiohttp import web
import aiohttp
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.hazmat.primitives.serialization import pkcs12

import aiosamstream.samsung_cert as sc


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--duid", required=True)
    parser.add_argument("--out-dir", default="tools/certs")
    parser.add_argument("--password-file", default="tools/certs/password.txt")
    parser.add_argument("--timeout", type=float, default=900)
    args = parser.parse_args()

    os.makedirs(args.out_dir, exist_ok=True)
    with open(args.password_file, encoding="utf-8") as fh:
        password = fh.read().strip()

    state = sc.new_state()
    url = sc.sign_in_url(state)
    future = asyncio.get_running_loop().create_future()

    async def callback(request: web.Request) -> web.Response:
        if request.method == "GET":
            body = request.query_string
        else:
            body = await request.text()
        # Abaikan probe/health-check yang tidak membawa data Samsung.
        probe = "code=" not in body
        if not probe and not future.done():
            future.set_result(body)
        if probe:
            return web.Response(text="waiting for samsung callback\n", content_type="text/plain")
        return web.Response(
            text="<html><body style='font-family:sans-serif;background:#111;color:#eee'>"
                 "<h2>Samsung sign-in diterima</h2><p>Kembali ke Termux, proses akan lanjut otomatis.</p>"
                 "</body></html>",
            content_type="text/html",
        )

    app = web.Application()
    app.router.add_post(sc.CALLBACK_PATH, callback)
    app.router.add_get(sc.CALLBACK_PATH, callback)
    runner = web.AppRunner(app)
    await runner.setup()
    await web.TCPSite(runner, "127.0.0.1", sc.CALLBACK_PORT).start()
    try:
        await web.TCPSite(runner, "::1", sc.CALLBACK_PORT).start()
    except OSError:
        pass

    with open("/tmp/opencode/signin-url.txt", "w", encoding="utf-8") as fh:
        fh.write(url + "\n")
    print("SIGNIN_URL=" + url, flush=True)

    try:
        body = await asyncio.wait_for(future, timeout=args.timeout)
    except asyncio.TimeoutError:
        print("TIMEOUT: tidak ada callback dalam batas waktu", flush=True)
        await runner.cleanup()
        return 2

    account = sc.parse_callback(body, state)
    print(f"LOGIN_OK {account.email}", flush=True)

    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    async with aiohttp.ClientSession() as session:
        issued = await sc.request_certificates(session, account, key, [args.duid])

    for name, identity in (("author", issued.author), ("distributor", issued.distributor)):
        blob = pkcs12.serialize_key_and_certificates(
            name.encode(),
            identity.key,
            identity.chain[0],
            list(identity.chain[1:]),
            serialization.BestAvailableEncryption(password.encode()),
        )
        path = os.path.join(args.out_dir, f"{name}.p12")
        with open(path, "wb") as fh:
            fh.write(blob)
        print(f"WROTE {path} ({len(blob)} bytes)", flush=True)

    print("DUIDS " + ", ".join(issued.duids), flush=True)
    print("DONE", flush=True)
    await runner.cleanup()
    return 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
