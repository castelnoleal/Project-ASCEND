#!/usr/bin/env python3
"""Builds admin/index.html from admin/admin.src.html, copying the game's online settings (the github block in
src/24-data-v5.js) and version, so the admin always uses the same repositories and key scramble as the game.
Usage: python3 tools/build_admin.py"""
import json, os, re, sys
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
data = open(os.path.join(root, 'src', '24-data-v5.js'), encoding='utf-8').read()
i = data.index('github:'); j = data.index('{', i); depth = 0
for k in range(j, len(data)):
    if data[k] == '{': depth += 1
    elif data[k] == '}':
        depth -= 1
        if depth == 0: block = data[j:k + 1]; break
cfg = {}
for key, val in re.findall(r"(\w+)\s*:\s*('(?:[^'\\]|\\.)*'|\d+)", block):
    cfg[key] = val[1:-1] if val.startswith("'") else int(val)
for need in ('repo', 'branch', 'dataRepo', 'dataBranch', 'keyFile', 'scramble'):
    if need not in cfg: sys.exit('missing ' + need + ' in the github settings')
ver = 'v5'
m = re.search(r"A\.VERSION\s*=\s*'([^']+)'", open(os.path.join(root, 'index.html'), encoding='utf-8').read()) if os.path.exists(os.path.join(root, 'index.html')) else None
if m: ver = m.group(1)
src = open(os.path.join(root, 'admin', 'admin.src.html'), encoding='utf-8').read()
out = src.replace('/*@CONFIG@*/null', json.dumps(cfg)).replace('/*@VERSION@*/', 'Admin ' + ver)
open(os.path.join(root, 'admin', 'index.html'), 'w', encoding='utf-8').write(out)
print('admin/index.html built for', cfg['dataRepo'], 'version', ver)
