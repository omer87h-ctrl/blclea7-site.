"""Check/refresh the exact existing desktop host asset list after source changes.

No directory expansion, host data, model download or historical receipt rewrite.
The corresponding private host additionally enforces immutable dependency pins.
"""
import argparse, hashlib, json
from pathlib import Path, PurePosixPath

p = argparse.ArgumentParser(); p.add_argument('--refresh', action='store_true'); args = p.parse_args()
root = Path(__file__).resolve().parents[1]; manifest = root / 'release/ai-host-assets.json'
value = json.loads(manifest.read_text()); seen = set(); changed = []; total = 0
assert value['schema'] == 'clea7.ai-public-host-assets/1' and len(value['files']) <= 1200
for row in value['files']:
    name = row['path']; rel = PurePosixPath(name)
    assert not rel.is_absolute() and str(rel) == name and name not in seen
    assert name in ('clea-mark.svg', 'site.css', 'site.js') or rel.parts[0] in ('studio', 'sense')
    assert not any(x.startswith('.') or '\\' in x for x in rel.parts)
    seen.add(name); file = root / name
    assert file.is_file() and not file.is_symlink() and file.resolve().is_relative_to(root)
    assert file.stat().st_size <= 16 * 1024 * 1024
    data = file.read_bytes(); total += len(data)
    current = {'path': name, 'bytes': len(data), 'sha256': hashlib.sha256(data).hexdigest()}
    if row != current:
        changed.append(name)
        if args.refresh: row.update(current)
assert total <= 64 * 1024 * 1024
if changed and not args.refresh:
    raise SystemExit('Host asset manifest is stale: ' + ', '.join(changed))
if args.refresh: manifest.write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({'format': 'clea40.host-assets/1', 'files': len(seen), 'bytes': total,
                  'refreshed': changed if args.refresh else [], 'passed': True}))
