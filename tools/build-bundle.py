#!/usr/bin/env python3
"""Rebuild js/bundle.js from modular JS files in exact dependency order."""
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ORDER = [
    "js/core/lazy.js",
    "js/core/util.js",
    "js/core/hash.js",
    "js/core/db.js",
    "js/core/store.js",
    "js/core/theme.js",
    "js/core/i18n.js",
    "js/core/keys.js",
    "js/core/focus.js",
    "js/core/ui.js",
    "js/data/net.js",
    "js/data/m3u.js",
    "js/data/xmltv.js",
    "js/data/xtream.js",
    "js/data/playlists.js",
    "js/data/epg.js",
    "js/data/library.js",
    "js/data/backup.js",
    "js/data/qr.js",
    "js/player.js",
    "js/reminder.js",
    "js/views/common.js",
    "js/views/home.js",
    "js/views/browse.js",
    "js/views/epg.js",
    "js/views/manage.js",
    "js/views/search.js",
    "js/views/playlists.js",
    "js/views/epg-sources.js",
    "js/views/epg-map.js",
    "js/views/settings.js",
    "js/app.js",
]

chunks = []
raw_total = 0
for rel in ORDER:
    path = os.path.join(ROOT, rel)
    with open(path, "r", encoding="utf-8") as fh:
        txt = fh.read()
    raw_total += len(txt)
    if txt.lstrip().startswith("/*"):
        txt = re.sub(r"/\*[\s\S]*?\*/", "", txt, count=1)
    lines = [
        line.rstrip()
        for line in txt.splitlines()
        if line.strip() and not line.strip().startswith("//")
    ]
    chunks.append(f"\n/* {rel} */\n" + "\n".join(lines) + ";\n")

bundle = "\n".join(chunks)
out_path = os.path.join(ROOT, "js", "bundle.js")
with open(out_path, "w", encoding="utf-8") as fh:
    fh.write(bundle)
print(f"Bundled {len(ORDER)} files: {raw_total} -> {len(bundle)} bytes -> {out_path}")
