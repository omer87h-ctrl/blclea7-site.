"""Build the spatial revision from the pinned SDK and public Runtime assets only."""
import hashlib
import json
from pathlib import Path
import zipfile

ROOT = Path(__file__).resolve().parents[1]
BASE = 'sense/downloads/BL-CLEA7-Core-SDK-0.48.0-test.zip'
OUT = BASE.replace('-test.zip', '-test-spatial.2.zip')
SHA = 'f9bd849e72d204db13bd8cd7de5f34314ab5bbe3edff3c9af7ac17b62ff5a30c'
FILES = ('clea-core.js', 'bil-compiler.js', 'bil-runtime.js', 'bil-authoring.js', 'depth.js',
         'standalone.js', 'sense-navigation.css', 'sense-navigation.js')
DOC = 'docs/BIL-SPATIAL-MATH.md'


def hashbytes(data):
    return hashlib.sha256(data).hexdigest()


def metadata(name, data):
    return dict(path=name, bytes=len(data), sha256=hashbytes(data))


def encode(obj):
    return (json.dumps(obj, ensure_ascii=False, indent=2)+'\n').encode()


def build():
    base = ROOT / BASE
    if hashbytes(base.read_bytes()) != SHA:
        raise ValueError('Unexpected parent SDK')
    with zipfile.ZipFile(base) as archive:
        files = {name:archive.read(name) for name in archive.namelist()}
    inventory = json.loads(files.pop('SDK-INVENTORY.json'))
    source = ROOT / 'sdk-source'
    for name in FILES:
        path = ROOT / 'studio/workbench' / name
        if path.is_symlink() or not path.resolve().is_relative_to(ROOT):
            raise ValueError('Invalid input')
        rel = 'web/workbench/'+name
        files[rel] = path.read_bytes()
        (source/rel).write_bytes(files[rel])
    # The desktop validator and JS bridge are also part of the public contract.
    for rel in (DOC, 'clea7/__main__.py', 'clea7/bil.py', 'sdk/bil-cli.cjs'):
        path = source/rel
        if path.is_symlink() or not path.resolve().is_relative_to(source):
            raise ValueError('Invalid SDK input')
        files[rel] = path.read_bytes()
    inventory['revision'] = 'spatial.2'
    inventory['baseSha256'] = SHA
    inventory['files'] = [metadata(n, files[n]) for n in sorted(files)]
    files['SDK-INVENTORY.json'] = encode(inventory)
    (source/'SDK-INVENTORY.json').write_bytes(files['SDK-INVENTORY.json'])
    target = ROOT / OUT
    with zipfile.ZipFile(target,'w',compression=zipfile.ZIP_DEFLATED) as archive:
        for name, raw in sorted(files.items()):
            item=zipfile.ZipInfo(name,(2026,12,12,0,0,0))
            item.create_system=3
            item.external_attr=0o100644<<16
            archive.writestr(item,raw,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
    status = source / 'SOURCE-STATUS.json'
    mirror = json.loads(status.read_bytes())
    mirror['archive'] = '../'+OUT
    mirror['archiveSha256'] = hashbytes(target.read_bytes())
    mirror['revision'] = 'spatial.2'
    names = {r['path'] for r in mirror['files']} | {DOC,'SDK-INVENTORY.json'} | {'web/workbench/'+n for n in FILES}
    mirror['files'] = [metadata(n,(source/n).read_bytes()) for n in sorted(names)]
    status.write_bytes(encode(mirror))
    print(json.dumps(dict(url=OUT, size_bytes=target.stat().st_size,sha256=mirror['archiveSha256'],entries=len(files))))

if __name__=='__main__':
    build()
