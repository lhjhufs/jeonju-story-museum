import json, sys, urllib.parse
sys.path.insert(0, __import__('os').path.dirname(__file__))
from el import req
u = req('GET', '/v1/user/subscription'); print('plan', u.get('tier'), 'used', u.get('character_count'), '/', u.get('character_limit'))
mine = req('GET', '/v1/voices')['voices']; print('my voices', len(mine))
for name in ['gauli', 'anna kim']:
    for v in mine:
        if name.split()[0] in v['name'].lower(): print('MINE', v['voice_id'], v['name'], v.get('category'))
    res = req('GET', '/v1/shared-voices?' + urllib.parse.urlencode({'search': name, 'page_size': 10}))
    for v in res.get('voices', [])[:6]:
        print('LIB', name, '|', v.get('voice_id'), '|', v.get('public_owner_id'), '|', v.get('name'), '|', v.get('language'), v.get('accent'), v.get('gender'), v.get('age'), '|', (v.get('description') or '')[:80], '| free_users_allowed=', v.get('free_users_allowed'))
