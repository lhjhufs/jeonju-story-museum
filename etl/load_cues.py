"""etl/cues/{work_id}.json 을 works.map_cues 에 넣는다. 키는 platform/.env 에서 읽고 출력하지 않는다.
사용: python3 load_cues.py SVW-002"""
import json, os, sys, urllib.request
ROOT = os.path.dirname(os.path.abspath(__file__))
env = {}
for line in open(os.path.join(ROOT, '..', '.env'), encoding='utf-8-sig'):
    if '=' in line and not line.lstrip().startswith('#'):
        k, v = line.split('=', 1); env[k.strip()] = v.strip()
URL = env['SUPABASE_URL'].rstrip('/'); KEY = env['SUPABASE_SERVICE_ROLE_KEY']
H = {'apikey': KEY, 'Content-Type': 'application/json', 'Prefer': 'return=representation'}
if not KEY.startswith('sb_secret_'): H['Authorization'] = f'Bearer {KEY}'
for wid in sys.argv[1:]:
    cues = json.load(open(os.path.join(ROOT, 'cues', f'{wid}.json'), encoding='utf-8'))
    r = urllib.request.Request(f'{URL}/rest/v1/works?work_id=eq.{wid}&select=work_id', method='PATCH', headers=H,
                               data=json.dumps({'map_cues': cues}, ensure_ascii=False).encode('utf-8'))
    with urllib.request.urlopen(r, timeout=60) as resp: print(wid, resp.status, resp.read().decode()[:80], 'cues', len(cues['cues']))
