import sys, os, urllib.parse
sys.path.insert(0, os.path.dirname(__file__))
from el import req
for gender in ['female', 'male']:
    for age in ['young', 'middle_aged', 'old']:
        res = req('GET', '/v1/shared-voices?' + urllib.parse.urlencode({'language': 'ko', 'gender': gender, 'age': age, 'page_size': 8, 'sort': 'usage_character_count_1y'}))
        for v in res.get('voices', []):
            print(gender[0], age[:6], '|', v['voice_id'], '|', v['public_owner_id'][:10], '|', v['name'][:38], '|', (v.get('description') or '').replace('\n', ' ')[:70], '|', v.get('use_case'))
