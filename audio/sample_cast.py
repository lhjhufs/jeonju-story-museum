import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from el import req
CAST = [
 ('1_순덕', '조금만 더. 오늘 물이 들어가야 올해 우리 식구가 먹고산다.', [('A_ParkHyunmi','JxIGrv4AVuvbo1Dxzryu'),('B_Bomisori','7oLyBHyhxAjrctX6ZQlw')]),
 ('2_개동', '어머니, 물꼬 터도 돼요? 윗논은 벌써 물이 찰랑해요.', [('A_Chris','PDoCXqBQFGsvfO0hNkEs'),('B_Taehyung','m3gJBS8OofDJfycyA2Ip')]),
 ('3_최영감', '순덕이! 관아에서 기별이 왔네. 영정 행차가 지날 길을 닦으라는구먼.', [('A_Namchun','5ON5Fnz24cnOozEQfGAm'),('B_BaekSan','UUeYkdN1qaI7Ihjcb3zW')]),
 ('4_분녀', '임금님이 편찮으셔서 날짜가 자꾸 미뤄진다더라. 대체 언제 오신다는 게야.', [('A_Haemi','ZjAPD4f11zlnEnZpKDgo'),('B_Azu','D3ws14YxTqcjPaXEOehR')]),
 ('5_박서방', '거기 누구요! 행차 길을 파헤치는 게 누구야!', [('A_Gauli','vrSe2nOGbmqowp1UW1iS'),('B_JangHo','UmYoqGlufKxhJ6NCx5Mv')]),
 ('6_젊은군졸', '아주머니, 길이 참 반듯합니다. 이 고을 사람들이 닦았다지요.', [('A_Krys','1W00IGEmNmwmsDeYy7ag'),('B_David','v1jVu1Ky28piIPEJqRrm')]),
]
out = os.path.join(os.path.dirname(__file__), 'samples'); os.makedirs(out, exist_ok=True)
for role, text, cands in CAST:
    for tag, vid in cands:
        a = req('POST', f'/v1/text-to-speech/{vid}?output_format=mp3_44100_128', {'text': text, 'model_id': 'eleven_multilingual_v2', 'voice_settings': {'stability': 0.45, 'similarity_boost': 0.75, 'style': 0.2}}, raw=True)
        fn = f'cast_{role}_{tag}.mp3'; open(os.path.join(out, fn), 'wb').write(a); print(fn, len(a))
u = req('GET', '/v1/user/subscription'); print('used', u.get('character_count'), '/', u.get('character_limit'))
