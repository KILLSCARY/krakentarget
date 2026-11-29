#!/usr/bin/env python3
"""Bundle src/*.js (in name order) into page.html -> ../agent-jokera.html.

The published artifact must be one self-contained page, so the modules are
concatenated inside a single strict-mode IIFE and share one scope.
"""
import pathlib, sys
root = pathlib.Path(__file__).resolve().parent
mods = sorted((root / 'src').glob('*.js'))
body = '\n'.join(f'// ---------- {m.name} ----------\n' + m.read_text(encoding='utf-8') for m in mods)
bundle = "(() => {\n'use strict';\n" + body + "\n})();"
page = (root / 'page.html').read_text(encoding='utf-8')
assert '/*__BUNDLE__*/' in page
out = page.replace('/*__BUNDLE__*/', bundle)
bad = [hex(ord(c)) for c in set(out) if 0x200b <= ord(c) <= 0x200f or 0x2028 <= ord(c) <= 0x202e or 0x2060 <= ord(c) <= 0x206f]
if bad:
    sys.exit(f'invisible characters in source: {bad}')
target = root.parent / 'agent-jokera.html'
target.write_text(out, encoding='utf-8')
(root / 'tests' / 'bundle.js').write_text(bundle, encoding='utf-8')
print(f'built {target.name}: {len(mods)} modules, {len(out) // 1024} KB')
