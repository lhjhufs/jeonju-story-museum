"""etl/atlas/stories.json 의 각 이야기를 story_sources.atlas 에 넣는다. 키는 platform/.env 에서 읽고 출력하지 않는다."""
import json, os, urllib.request
ROOT = os.path.dirname(os.path.abspath(__file__))
env = {}
for line in open(os.path.join(ROOT, '..', '.env'), encoding='utf-8-sig'):
    if '=' in line and not line.lstrip().startswith('#'):
        k, v = line.split('=', 1); env[k.strip()] = v.strip()
URL = env['SUPABASE_URL'].rstrip('/'); KEY = env['SUPABASE_SERVICE_ROLE_KEY']
H = {'apikey': KEY, 'Content-Type': 'application/json', 'Prefer': 'return=minimal'}
if not KEY.startswith('sb_secret_'): H['Authorization'] = f'Bearer {KEY}'
d = json.load(open(os.path.join(ROOT, 'atlas', 'stories.json'), encoding='utf-8'))
for sid, a in d['stories'].items():
    a = dict(a, era_label=next(e['label'] for e in d['eras'] if e['id'] == a['era']))
    r = urllib.request.Request(f'{URL}/rest/v1/story_sources?source_id=eq.{sid}', method='PATCH', headers=H,
                               data=json.dumps({'atlas': a}, ensure_ascii=False).encode('utf-8'))
    with urllib.request.urlopen(r, timeout=60) as resp: print(sid, resp.status)
