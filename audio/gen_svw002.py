"""SVW-002 전체 음성 생성. 이미 만든 파일은 건너뛴다. 키는 출력하지 않는다."""
import json, os, sys, subprocess, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from el import req
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
VOICE = {  # 2026-12-11 연구자 선택: 내레이터 Park Hyun-mi, 순덕 Bomisori, 나머지는 A 후보
 'CH-N':  ('Park Hyun-mi', 'JxIGrv4AVuvbo1Dxzryu'),
 'CH-01': ('Bomisori',     '7oLyBHyhxAjrctX6ZQlw'),
 'CH-02': ('Chris',        'PDoCXqBQFGsvfO0hNkEs'),
 'CH-03': ('Namchun',      '5ON5Fnz24cnOozEQfGAm'),
 'CH-04': ('Haemi',        'ZjAPD4f11zlnEnZpKDgo'),
 'CH-05': ('Gauli',        'vrSe2nOGbmqowp1UW1iS'),
 'CH-06': ('Krys',         '1W00IGEmNmwmsDeYy7ag'),
}
SET = {'stability': 0.45, 'similarity_boost': 0.75, 'style': 0.2}
out = os.path.join(ROOT, 'web', 'public', 'audio', 'SVW-002'); os.makedirs(out, exist_ok=True)
segs = [s for s in json.load(open(os.path.join(ROOT, 'etl', 'out', 'json', '15_segments.json'), encoding='utf-8')) if s['work_id'] == 'SVW-002']
limit = float(sys.argv[1]) if len(sys.argv) > 1 else 150
t0 = time.time(); done = 0
for s in segs:
    if s['seg_type'] == 'sfx' or not s.get('speaker'): continue
    fp = os.path.join(out, s['seg_id'] + '.mp3')
    if os.path.exists(fp) and os.path.getsize(fp) > 1000: continue
    if time.time() - t0 > limit: print('TIME_LIMIT'); break
    vid = VOICE[s['speaker']][1]
    a = req('POST', f'/v1/text-to-speech/{vid}?output_format=mp3_44100_128', {'text': s['text'], 'model_id': 'eleven_multilingual_v2', 'voice_settings': SET}, raw=True)
    open(fp, 'wb').write(a); done += 1; print(s['seg_id'], len(a), flush=True)
print('generated', done)
# 매니페스트: 길이 측정
man = []
for s in segs:
    fp = os.path.join(out, s['seg_id'] + '.mp3')
    if not os.path.exists(fp): continue
    d = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', fp]).strip())
    man.append({'seg_id': s['seg_id'], 'speaker': s['speaker'], 'voice': VOICE[s['speaker']][0], 'audio_path': f'SVW-002/{s["seg_id"]}.mp3', 'duration': round(d, 2)})
json.dump({'voices': VOICE, 'settings': SET, 'model': 'eleven_multilingual_v2', 'segments': man}, open(os.path.join(out, 'manifest.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('manifest', len(man))
