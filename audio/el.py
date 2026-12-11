"""ElevenLabs 도우미. 키는 platform/.env 에서 읽고 출력하지 않는다."""
import json, os, sys, urllib.request, urllib.parse, urllib.error
ENV = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '.env')
KEY = ''
for line in open(ENV, encoding='utf-8-sig'):
    if line.strip().startswith('ELEVENLABS_API_KEY='): KEY = line.split('=', 1)[1].strip()
BASE = 'https://api.elevenlabs.io'
def req(method, path, body=None, raw=False):
    r = urllib.request.Request(BASE + path, method=method, data=json.dumps(body).encode() if body is not None else None,
        headers={'xi-api-key': KEY, 'Content-Type': 'application/json', 'Accept': 'audio/mpeg' if raw else 'application/json'})
    try:
        with urllib.request.urlopen(r, timeout=120) as resp: return resp.read() if raw else json.loads(resp.read())
    except urllib.error.HTTPError as e:
        raise SystemExit(f'HTTP {e.code}: {e.read().decode("utf-8", "replace")[:400]}')
