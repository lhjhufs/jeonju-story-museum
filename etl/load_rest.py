"""out/json/*.json 을 Supabase REST(PostgREST)로 적재한다.
관리자 키는 platform/.env 에서 읽으며 화면에 출력하지 않는다.
실행: python3 load_rest.py [--dry-run]"""
import json, os, sys, glob, urllib.request, urllib.error
HERE = os.path.dirname(os.path.abspath(__file__))
ENV = os.path.join(HERE, '..', '.env')
def load_env():
    env = {}
    if os.path.exists(ENV):
        for line in open(ENV, encoding='utf-8-sig'):
            line = line.strip()
            if line and not line.startswith('#') and '=' in line:
                k, v = line.split('=', 1); env[k.strip()] = v.strip()
    return env
env = load_env()
URL = env.get('SUPABASE_URL', '').rstrip('/'); KEY = env.get('SUPABASE_SERVICE_ROLE_KEY', '')
DRY = '--dry-run' in sys.argv
if not DRY and (not URL or not KEY):
    sys.exit('platform/.env 에 SUPABASE_URL 과 SUPABASE_SERVICE_ROLE_KEY 를 넣어 주세요.')
HEADERS = {'apikey': KEY, 'Content-Type': 'application/json', 'Prefer': 'return=minimal,resolution=merge-duplicates'}
if KEY and not KEY.startswith('sb_secret_'):
    HEADERS['Authorization'] = f'Bearer {KEY}'   # 레거시 service_role(JWT) 키
def post(table, rows):
    req = urllib.request.Request(f'{URL}/rest/v1/{table}', data=json.dumps(rows, ensure_ascii=False).encode('utf-8'), method='POST',
        headers=HEADERS)
    try:
        with urllib.request.urlopen(req, timeout=120) as r: return r.status
    except urllib.error.HTTPError as e:
        raise SystemExit(f'{table} 적재 실패: HTTP {e.code} {e.read().decode("utf-8", "replace")[:500]}')
total = 0
for f in sorted(glob.glob(os.path.join(HERE, 'out', 'json', '*.json'))):
    table = os.path.basename(f)[3:-5]; rows = json.load(open(f, encoding='utf-8'))
    size = 200 if table != 'articles' else 100
    for i in range(0, len(rows), size):
        if not DRY: post(table, rows[i:i + size])
    total += len(rows); print(f'{table}: {len(rows)}행 {"(시험)" if DRY else "적재"}')
print(f'합계 {total}행')
