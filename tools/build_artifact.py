#!/usr/bin/env python3
"""Bundle the game into ONE html file for publishing as a claude.ai Artifact.

The Artifact viewer only allows inline scripts/styles (plus Google Fonts), so
this inlines every <script src> from index.html in order, inlines the CSS,
and swaps the vendored @font-face rules for the same fonts from Google Fonts.
The game itself needs no build step; this is only for publishing.

Usage: python3 tools/build_artifact.py   ->  dist/cultivation-adventure.html
"""
import os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "dist", "cultivation-adventure.html")

index = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
scripts = re.findall(r'<script src="([^"]+)"></script>', index)
css = open(os.path.join(ROOT, "css", "style.css"), encoding="utf-8").read()
css = re.sub(r"/\* Vendored fonts.*?\*/\s*", "", css, flags=re.S)
css = re.sub(r"@font-face\s*\{.*?\}\s*", "", css, flags=re.S)

parts = [
    "<title>Cultivation Adventure</title>",
    '<meta name="theme-color" content="#2a2723">',
    '<link rel="preconnect" href="https://fonts.googleapis.com">',
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>',
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?'
    'family=EB+Garamond:wght@400..800&family=Kaushan+Script&display=block">',
    "<style>\n" + css + "\n</style>",
    '<div id="stage"><canvas id="game"></canvas></div>',
]
for src in scripts:
    code = open(os.path.join(ROOT, src), encoding="utf-8").read()
    code = code.replace("</script", "<\\/script")
    parts.append("<script>/* " + src + " */\n" + code + "\n</script>")

os.makedirs(os.path.dirname(OUT), exist_ok=True)
open(OUT, "w", encoding="utf-8").write("\n".join(parts) + "\n")
print("wrote", os.path.relpath(OUT, ROOT), os.path.getsize(OUT), "bytes,", len(scripts), "scripts")
