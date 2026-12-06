"""Anonymous HTTPS checks against the deployed owner domain, with no credentials."""
from pathlib import Path,PurePosixPath
import hashlib,json,time,urllib.request,urllib.error,urllib.parse
ROOT=Path(__file__).resolve().parents[1]
BASE='https://clea7.brzoilokalno.com/'
REPO='omer87h-ctrl/blclea7-site.'
TAG='clea7-0.15.0-5baaace'
def fetch_release_metadata(tag=TAG):
 url='https://api.github.com/repos/'+REPO+'/releases/tags/'+tag
 try:
  with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'BL-CLEA7-anonymous-download-check'}),timeout=30) as response:
   return json.load(response)
 except urllib.error.HTTPError as error:
  limited=error.code==429 or error.code==403 and (error.headers.get('X-RateLimit-Remaining')=='0' or b'rate limit' in error.read(4096).lower())
  if not limited:raise
  return None

def anonymous_full_download(item,expected):
 request=urllib.request.Request(expected,headers={'User-Agent':'BL-CLEA7-anonymous-download-check'})
 digest=hashlib.sha256();size=0;head=b''
 with urllib.request.urlopen(request,timeout=60) as response:
  final=urllib.parse.urlsplit(response.url)
  assert final.scheme=='https' and final.hostname and (final.hostname=='github.com' or final.hostname.endswith('.githubusercontent.com'))
  assert response.status==200
  while True:
   chunk=response.read(min(1024*1024,item['size_bytes']-size+1))
   if not chunk:break
   if not head:head=chunk[:4096]
   size+=len(chunk);assert size<=item['size_bytes'];digest.update(chunk)
 assert size==item['size_bytes'] and digest.hexdigest()==item['sha256'],'Anonymous binary hash differs: '+item['key']
 assert valid_magic(item,head)
 return {'key':item.get('key') or item['name'],'bytes':size,'sha256':digest.hexdigest(),'anonymousDownloadProbeBytes':len(head),'releaseDigestMatches':None,'anonymousDownloadSha256Verified':True,'metadataStatus':'github-api-rate-limited'}

def valid_magic(item,head):
 if item.get('key')=='installer' or item.get('name','').endswith('.exe'):return head.startswith(b'MZ')
 if item.get('name','').endswith('.clea7'):return head.lstrip().startswith(b'{') or head.startswith(b'PK\x03\x04')
 return head.startswith(b'PK\x03\x04')

def native_checks(native):
 tag=native['tag'];assert native['repository']==REPO and native['assets']
 release=fetch_release_metadata(tag)
 if release is not None:assert not release.get('draft') and release['tag_name']==tag
 verified=[]
 for item in native['assets']:
  expected='https://github.com/'+REPO+'/releases/download/'+tag+'/'+item['name']
  assert item['url']==expected
  if release is None:
   verified.append(anonymous_full_download(item,expected));continue
  asset=next(a for a in release['assets'] if a['name']==item['name'])
  assert asset['digest']=='sha256:'+item['sha256'] and asset['size']==item['size_bytes'] and asset['browser_download_url']==expected
  request=urllib.request.Request(expected,headers={'User-Agent':'BL-CLEA7-anonymous-download-check','Range':'bytes=0-4095'})
  with urllib.request.urlopen(request,timeout=30) as response:
   final=urllib.parse.urlsplit(response.url)
   assert final.scheme=='https' and final.hostname and (final.hostname=='github.com' or final.hostname.endswith('.githubusercontent.com'))
   assert response.status in (200,206)
   if response.status==206:assert response.headers['Content-Range'].startswith('bytes 0-') and response.headers['Content-Range'].endswith('/'+str(item['size_bytes']))
   else:assert int(response.headers['Content-Length'])==item['size_bytes']
   head=response.read(4096);assert valid_magic(item,head)
  verified.append({'key':item.get('key') or item['name'],'bytes':item['size_bytes'],'sha256':item['sha256'],'anonymousDownloadProbeBytes':len(head),'releaseDigestMatches':True,'metadataStatus':'verified'})
 return verified

def native_manifests(catalog):
 """Resolve the current Windows/Android pointer without treating it as a tag."""
 manifests=[];seen=set()
 current=catalog.get('native_current',catalog['native'])
 keys=['native']
 if current.get('state')=='published' and 'tag' not in current:
  for platform in ('windows','android'):
   key=current.get(platform)
   assert key==platform+'_current','Unknown current native catalog pointer.'
   entry=catalog[key]
   assert entry.get('state')=='published' and entry.get('version')==current['version'],'Current native pointer/version differs.'
   keys.append(key)
 elif current.get('state')=='published':
  manifests.append(current);seen.add((current['repository'],current['tag']))
 keys.extend(key for key in ('windows_current','android_current') if key in catalog)
 for key in keys:
  entry=catalog[key]
  if entry.get('state')!='published':continue
  assert entry.get('tag') and entry.get('assets'),'Published native release has no tag/assets.'
  identity=(entry['repository'],entry['tag'])
  if identity not in seen:manifests.append(entry);seen.add(identity)
 return manifests
def read(path,maximum_bytes=8*1024*1024):
 assert type(maximum_bytes) is int and 0<maximum_bytes<=16*1024*1024
 request=urllib.request.Request(BASE+path,headers={'User-Agent':'BL-CLEA7-public-delivery-check','Cache-Control':'no-cache'})
 with urllib.request.urlopen(request,timeout=20) as response:
  if response.status!=200 or not response.url.startswith(BASE):raise ValueError('Unexpected public status or redirect for '+path)
  data=response.read(maximum_bytes+1)
  assert len(data)<=maximum_bytes,'Public response exceeds the reviewed byte budget: '+path
  return data

def current_ai_checks(legacy,host):
 """Historical receipts stay immutable; deployed files must match today's code."""
 assert host['schema']=='clea7.ai-public-host-assets/1'
 assert len(host['files'])<=1200 and sum(row['bytes'] for row in host['files'])<=64*1024*1024
 paths=sorted({row['path'] for row in legacy['files']}|{row['path'] for row in host['files']})
 verified=[];changed=[]
 historical={row['path']:row for row in legacy['files']}
 for name in paths:
  path=PurePosixPath(name)
  assert not path.is_absolute() and str(path)==name and '..' not in path.parts
  file=ROOT/name
  assert not file.is_symlink() and file.resolve().is_relative_to(ROOT.resolve())
  expected=file.read_bytes();size=len(expected)
  assert 0<size<=16*1024*1024
  expected_sha=hashlib.sha256(expected).hexdigest()
  data=read(name,maximum_bytes=size)
  assert len(data)==size and hashlib.sha256(data).hexdigest()==expected_sha,'Current AI source differs from the reviewed checkout: '+name
  verified.append({'path':name,'bytes':size,'sha256':expected_sha})
  previous=historical.get(name)
  if previous and (previous['bytes']!=size or previous['sha256']!=expected_sha):changed.append(name)
 return {'files':verified,'historical020ReceiptPreserved':True,'currentSourceDiffersFromHistoricalSnapshot':changed}
def check():
 home=read('').decode();assert 'ILDuA90WSVz2FTZdmWleQ0lzbGCLmFndZ6wlT5V74Ow' in home;assert 'studio/workbench/' in home
 verified_pages=[]
 for name in ['index.html','proizvodi.html','vizija.html','dokumentacija.html','preuzimanja.html','ai.html','privatnost.html','bil.html','novosti.html']:
  assert read(name)==(ROOT/name).read_bytes(),'Published page is not yet current: '+name
  verified_pages.append(name)
 for name in ['razgovor/index.html','razgovor/boot.js','razgovor/standalone.css']:
  assert read(name)==(ROOT/name).read_bytes(),'Published standalone conversation differs: '+name
  verified_pages.append(name)
 page=read('preuzimanja.html').decode();assert 'Preuzmi SDK' in page and '/actions/runs/' not in page
 assert b'BIL' in read('bil.html')
 compiler=read('studio/workbench/bil-compiler.js');assert compiler==(ROOT/'studio/workbench/bil-compiler.js').read_bytes(),'Published BIL compiler differs.'
 engine=read('studio/workbench/engine.js');assert engine==(ROOT/'studio/workbench/engine.js').read_bytes(),'Published runtime differs from verified source.'
 for path in ['studio/workbench/working-cache.js','studio/workbench/clea-draw.js','studio/workbench/clea-core.js','studio/launcher/player.html','studio/launcher/player.js','studio/workbench/bil-authoring.js','studio/workbench/bil-studio.js','studio/workbench/bil-designer.js','studio/workbench/bil-runtime.js','studio/workbench/index.html']:
  assert read(path)==(ROOT/path).read_bytes(),'Published Studio differs: '+path
 assert b'CLEA7Library' in read('studio/launcher/library.js')
 ai=json.loads(read('release/ai-020.json'));assert ai==json.loads((ROOT/'release/ai-020.json').read_text()),'AI manifest is not current.'
 host=json.loads(read('release/ai-host-assets.json'));assert host==json.loads((ROOT/'release/ai-host-assets.json').read_text()),'Host manifest is not current.'
 ai_current=current_ai_checks(ai,host)
 catalog=json.loads(read('releases.json'));expected=json.loads((ROOT/'releases.json').read_text());assert catalog==expected,'Published catalogue is not current.'
 verified=[]
 for entry in catalog['published']:
  path=entry['url'];assert path.startswith(('downloads/','sense/downloads/')) and '..' not in path and ':' not in path
  data=read(path);assert len(data)==entry['size_bytes'] and hashlib.sha256(data).hexdigest()==entry['sha256'],path
  verified.append({'path':path,'bytes':len(data),'sha256':entry['sha256']})
 if expected['native']['state']=='published':assert catalog['native']==expected['native'],'Published catalog is not yet current.'
 native=[asset for manifest in native_manifests(catalog) for asset in native_checks(manifest)]
 report={'format':'clea7.live-delivery-check/2','url':BASE,'anonymous':True,'runtimeMatchesVerifiedSource':True,'publicPagesMatchVerifiedSource':verified_pages,'currentAI':ai_current,'downloads':verified,'nativeStatus':catalog['native']['state'],'nativeDownloads':native}
 target=ROOT/'test-evidence/live-delivery.json';target.parent.mkdir(exist_ok=True);target.write_text(json.dumps(report,indent=2)+'\n');print('PUBLIC_LIVE_DELIVERY '+json.dumps(report))
if __name__=='__main__':
 for attempt in range(4):
  try:check();break
  except (OSError,ValueError,AssertionError) as error:
   if attempt==3:raise SystemExit('PUBLIC_LIVE_CHECK_FAILED '+str(error))
   print('Waiting for deployment/CDN, retry',attempt+1);time.sleep(5)
