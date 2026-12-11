import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from el import req
TEXT = '전주 가까운 들. 순덕은 해 뜨기 전부터 논둑에 나와 있었습니다. 올해는 물이 늦었습니다.'
for name, vid in [('gauli', 'vrSe2nOGbmqowp1UW1iS'), ('anna_kim', 'uyVNoMrnUku1dZyVEXwD')]:
    audio = req('POST', f'/v1/text-to-speech/{vid}?output_format=mp3_44100_128',
        {'text': TEXT, 'model_id': 'eleven_multilingual_v2', 'voice_settings': {'stability': 0.5, 'similarity_boost': 0.75}}, raw=True)
    open(os.path.join(os.path.dirname(__file__), 'samples', f'sample_{name}.mp3'), 'wb').write(audio); print(name, len(audio), 'bytes')
u = req('GET', '/v1/user/subscription'); print('used', u.get('character_count'), '/', u.get('character_limit'))
