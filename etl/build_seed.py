"""기존 연구 DB와 JSON을 읽어 Supabase에 넣을 seed SQL을 만든다. 원본은 읽기 전용으로 연다.
실행: python3 build_seed.py  (결과: out/seed_*.sql, out/stats.json)"""
import json, sqlite3, re, hashlib, os, unicodedata
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(os.path.dirname(__file__), 'out'); os.makedirs(OUT, exist_ok=True)
P = lambda *a: os.path.join(ROOT, *a)
src = sqlite3.connect(f"file:{P('database','jeonju_history.db')}?mode=ro", uri=True)
corp = sqlite3.connect(f"file:{P('database','analysis_corpus_type1.db')}?mode=ro", uri=True)
J = lambda *a: json.load(open(P(*a), encoding='utf-8'))

class ARR(list): pass
class JS:
    def __init__(self, v): self.v = v
def q(v): return v
def arr(v): return ARR(v) if v else None
def js(v): return None if v is None else JS(v)
def sql(v):
    if v is None: return 'null'
    if isinstance(v, bool): return 'true' if v else 'false'
    if isinstance(v, (int, float)): return str(v)
    if isinstance(v, ARR): return 'array[' + ','.join(sql(str(x)) for x in v) + ']::text[]'
    if isinstance(v, JS): return sql(json.dumps(v.v, ensure_ascii=False)) + '::jsonb'
    return "'" + str(v).replace("'", "''") + "'"
def raw(v):
    if isinstance(v, JS): return v.v
    if isinstance(v, ARR): return list(v)
    return v
def norm(s): return re.sub(r'\s+', '', unicodedata.normalize('NFC', s or ''))

rows_by_table = {}  # table -> list of dict(raw values)
cols = {}
def add(table, row):
    cols.setdefault(table, list(row.keys()))
    rows_by_table.setdefault(table, []).append(row)

# ---------- Layer 1 ----------
texts = {}
for r in corp.execute('select article_id,annals_name,king_name,record_type,volume,reign_year,date_original,title_ko,original_text,text_chars,source_url,rights_status from articles'):
    aid = r[0]; texts[aid] = r[8]
    assert '제1유형' in (r[11] or '') or 'type1' in (r[11] or '').lower() or r[11], r
    add('articles', dict(article_id=q(aid), annals_name=q(r[1]), king_name=q(r[2]), record_type=q(r[3]), volume=q(r[4]),
        reign_year=q(r[5]), date_original=q(r[6]), title_ko=q(r[7]), original_text=q(r[8]), text_chars=q(r[9]), source_url=q(r[10])))
def verified(aid, quote):
    if not quote or aid not in texts: return None
    return norm(quote) in norm(texts[aid])

for r in corp.execute('select keyword_id,hangeul,hanja,keyword_type,verification_status from keywords'):
    add('keywords', dict(keyword_id=q(r[0]), term=q(f"{r[1]}({r[2]})" if r[2] else r[1]), term_kind=q(r[3]), note=q(r[4])))
for r in corp.execute('select distinct article_id,keyword_id,matched_field from article_matches'):
    add('article_keyword_matches', dict(article_id=q(r[0]), keyword_id=q(r[1]), matched_field=q(r[2])))
for r in src.execute('select relevance_code,name_ko,coalesce(v2_definition,definition),v2_decision_rule from relevance_categories'):
    add('relevance_categories', dict(code=q(r[0]), name_ko=q(r[1]), definition=q(r[2]), decision_rule=q(r[3])))
for r in src.execute('select type_id,name_ko,coalesce(v2_definition,description) from heritage_resource_types'):
    add('heritage_types', dict(type_id=q(r[0]), name_ko=q(r[1]), definition=q(r[2])))

scr_ids = set()
for r in src.execute('''select screening_id,article_id,relevance_class,relevance_reason,boundary_note,evidence_type,entity_type,
        actual_referent_candidate,search_mismatch_type,prompt_version,analysis_run_id from article_ai_screening'''):
    code = (r[2] or '')[:2] or None
    scr_ids.add(r[0])
    add('screenings', dict(screening_id=q(r[0]), article_id=q(r[1]), relevance_code=q(code), relevance_reason=q(r[3]), boundary_note=q(r[4]),
        evidence_type=q(r[5]), entity_type=q(r[6]), actual_referent=q(r[7]), mismatch_type=q(r[8]), prompt_version=q(r[9]), analysis_run=q(r[10])))
for r in src.execute('select id,screening_id,quote_text,supports,evidence_type,verified_exists_in_original,normalization_used from article_ai_screening_quotes'):
    add('screening_quotes', dict(id=q(r[0]), screening_id=q(r[1]), quote_text=q(r[2]), supports=q(r[3]), evidence_type=q(r[4]),
        verified_in_original=q(bool(r[5]) if r[5] is not None else None), normalization_used=q(bool(r[6]) if r[6] is not None else None)))

ev_rows = []
for r in src.execute('select event_id,title_ko,summary_ko,occurred_text_original,primary_type_id from hist_events'):
    add('events', dict(event_id=q(r[0]), title_ko=q(r[1]), summary_ko=q(r[2]), occurred_text_original=q(r[3]), primary_type_id=q(r[4]), origin=q('detail_v2')))
for r in src.execute('select event_id,article_id,source_role,record_date_original,evidence_type,quote_text,note from hist_event_sources'):
    add('event_sources', dict(event_id=q(r[0]), article_id=q(r[1]), role=q(r[2]), record_date_original=q(r[3]), evidence_type=q(r[4]),
        quote_text=q(r[5]), quote_verified=q(verified(r[1], r[5])), note=q(r[6])))

# ---------- Layer 2 ----------
S1 = J('story_vault','prototype_contents','story_source_samples','story_source_samples.json')['sources']
S2 = J('story_vault','prototype_contents','story_source_samples','story_sources_stage10.json')['sources']
for s in S1 + S2:
    add('story_sources', dict(source_id=q(s['source_id']), parent_source_id=q(s.get('parent_source_id')), title=q(s['title']), one_line=q(s.get('one_line')),
        period=q(s.get('period')), historical_summary=q(s.get('historical_summary')), core_conflict=q(s.get('core_conflict')),
        conflict_codes=arr(s.get('conflict_codes')), genre_candidates=arr(s.get('genre_candidates')), mood=arr(s.get('mood')),
        universal_themes=arr(s.get('universal_themes')), local_culture_codes=arr(s.get('local_culture_codes')),
        creative_zones=js(s.get('creative_zones')), no_go_zones=js(s.get('no_go_zones')), narrative_questions=js(s.get('narrative_questions')),
        unverified=js(s.get('unverified')), places=js(s.get('places')), persons=js(s.get('persons')), media_expansion=js(s.get('media_expansion')),
        rights=js(s.get('rights')), verification_note=q(s.get('verification_status')), raw=js(s)))
order = {s['source_id']: i for i, s in enumerate(S1 + S2)}
# parent는 FK라서 부모가 먼저 들어가야 한다 → S1(부모) 다음 S2(자식) 순서 유지됨
for s in S1:
    for i, ref in enumerate(s.get('layer1_refs') or []):
        add('source_articles', dict(source_id=q(s['source_id']), article_id=q(ref['article_id']), role=q(ref.get('role')), seq=q(i + 1)))
for s in S2:
    for f in s.get('fact_skeleton') or []:
        eid = f"EV-{s['source_id'].replace('-', '')}-{int(f['order']):02d}"
        add('events', dict(event_id=q(eid), title_ko=q(f['fact'][:60]), summary_ko=q(f['fact']), occurred_text_original=q(f.get('date')),
            primary_type_id=None, origin=q('story_fact_skeleton')))
        add('event_sources', dict(event_id=q(eid), article_id=q(f['article_id']), role=q('primary'), record_date_original=q(f.get('date')),
            evidence_type=q('source_direct'), quote_text=q(f.get('quote')), quote_verified=q(verified(f['article_id'], f.get('quote'))),
            note=q(f.get('status_A'))))
        add('source_events', dict(source_id=q(s['source_id']), event_id=q(eid), seq=q(int(f['order']))))
        add('source_articles', dict(source_id=q(s['source_id']), article_id=q(f['article_id']), role=q('fact_skeleton'), seq=q(int(f['order']))))

# ---------- Layer 3 ----------
W = J('story_vault','prototype_contents','works','SVW-002_scenes.json')
wid = W['work_id']
add('works', dict(work_id=q(wid), source_id=q(W['source_id']), title=q(W['title_ko']), version=q(W.get('version')), content_status=q(W.get('content_status')),
    genre=q(W.get('genre')), target_length=q(W.get('target_length')), disclaimer=q(W.get('disclaimer_ko')), base_map_id=q('JJM-23'),
    presentation_rules=js(W.get('presentation_rules')), creative_elements=js(W.get('creative_elements')), guardrail_checks=js(W.get('guardrail_checks')),
    raw=js({k: v for k, v in W.items() if k not in ('scenes',)})))
fam = J('story_vault','prototype_contents','works','work_family.json')
adapted = {e['to']: e['from'] for e in fam.get('edges', []) if str(e.get('type', '')).startswith('adapted_as')}
for n in fam.get('nodes', []):
    if n.get('kind') == 'work' and n.get('id') != wid:
        add('works', dict(work_id=q(n['id']), source_id=q(adapted.get(n['id'])), title=q(n.get('title') or n['id']), version=q('plan'),
            content_status=q('ARCHIVED_REFERENCE' if n.get('status') == 'archived_reference' else 'PLANNED_NO_SCENARIO'), genre=q(n.get('genre')), target_length=None, disclaimer=None, base_map_id=None,
            presentation_rules=None, creative_elements=None, guardrail_checks=None, raw=js(n)))
for ch in W['characters']:
    add('characters', dict(work_id=q(wid), char_id=q(ch['char_id']), name=q(ch['name']), char_type=q(ch.get('type')),
        label=q(ch.get('label')) if ch.get('label') in ('HF','HI','CR','FC','FD','FS','UV','NOTICE') else None,
        profile=q(ch.get('profile')), voice_id=None))
seg_total = hf_total = hf_linked = 0; quote_checks = []
for sc in W['scenes']:
    add('scenes', dict(work_id=q(wid), scene_id=q(sc['scene_id']), seq=q(int(sc['sequence'])), title=q(sc.get('title')), time_label=q(sc.get('time_label')),
        place_id=q(sc.get('place_id')), camera=js(sc.get('camera')), highlight_place_ids=arr(sc.get('highlight_place_ids')), sound=js(sc.get('sound')),
        illustration_brief=q(sc.get('illustration_brief')), audio_path=None, duration_sec=None))
    for i, g in enumerate(sc['segments']):
        seg_total += 1
        add('segments', dict(seg_id=q(g['seg_id']), work_id=q(wid), scene_id=q(sc['scene_id']), seq=q(i + 1), seg_type=q(g.get('type')),
            speaker=q(g.get('speaker')), label=q(g['label']), text=q(g['text']), consistent_with=js(g.get('consistent_with')),
            audio_path=None, start_sec=None, end_sec=None))
        quotes = g.get('evidence_quotes') or []
        if g['label'] == 'HF':
            hf_total += 1
            if g.get('evidence'): hf_linked += 1
        for j, aid in enumerate(g.get('evidence') or []):
            qt = quotes[j] if j < len(quotes) else None
            v = verified(aid, qt); quote_checks.append(v)
            add('segment_evidence', dict(seg_id=q(g['seg_id']), article_id=q(aid), event_id=None, quote_text=q(qt), quote_verified=q(v)))
for i, c in enumerate(W.get('history_cards') or []):
    add('history_cards', dict(card_id=q(c['card_id']), work_id=q(wid), seq=q(i + 1), title=q(c.get('title')),
        label=q(c.get('label')) if c.get('label') in ('HF','HI','CR','FC','FD','FS','UV','NOTICE') else None, text=q(c.get('text')), used_in=arr(c.get('used_in'))))
    ev = c.get('evidence') or []; qs = c.get('evidence_quotes') or []
    for qt in (qs or [None]):
        for aid in ev:
            if qt is None or verified(aid, qt) or len(ev) == 1:
                v = verified(aid, qt); quote_checks.append(v)
                add('card_evidence', dict(work_id=q(wid), card_id=q(c['card_id']), article_id=q(aid), quote_text=q(qt), quote_verified=q(v)))
                break

# ---------- 지도 ----------
M = J('historical_maps','prototype','data','maps.json')['maps']
for m in M:
    if '제1유형' not in m['license']: continue
    add('maps', dict(map_id=q(m['map_id']), title_ko=q(m['title_ko']), title_hanja=q(m.get('title_hanja')), holder=q(m.get('holder')),
        accession=q(m.get('accession')), date_text=q(m.get('date_text')), license=q(m['license']), source_url=q(m.get('source_url')),
        attribution=q(m['attribution']), width=q(m.get('width')), height=q(m.get('height')), dzi_path=q(m.get('dzi')),
        anachronism_note=q('지도 제작 시기와 이야기 속 시대가 다를 수 있습니다.')))
PL = J('historical_maps','prototype','data','places.json')
for p in PL['places']:
    w, h = p.get('original_image_width'), p.get('original_image_height')
    add('places', dict(place_id=q(p['place_id']), map_id=q(p.get('map_id')), name_ko=q(p.get('reading_ko') or p.get('modern_name')),
        name_hanja=q(p.get('historical_name')), kind=q(p.get('category')),
        image_x=q(round(p['normalized_x'] * w, 1)) if p.get('normalized_x') is not None and w else None,
        image_y=q(round(p['normalized_y'] * h, 1)) if p.get('normalized_y') is not None and h else None,
        modern_lat=q(p.get('modern_latitude')), modern_lon=q(p.get('modern_longitude')),
        location_status=q(p.get('identification_status')), note=q(p.get('identification_evidence'))))

# ---------- SQL·JSON 쓰기 (FK 순서) ----------
ORDER = ['articles','keywords','article_keyword_matches','relevance_categories','heritage_types','screenings','screening_quotes',
         'events','event_sources','story_sources','source_events','source_articles','works','characters','scenes','segments',
         'segment_evidence','history_cards','card_evidence','maps','places']
JDIR = os.path.join(OUT, 'json'); os.makedirs(JDIR, exist_ok=True)
for f in os.listdir(OUT):
    if f.startswith('seed_'): os.remove(os.path.join(OUT, f))
files = []; buf = []; size = 0; n = 0
def flush():
    global buf, size, n
    if not buf: return
    n += 1; fn = os.path.join(OUT, f'seed_{n:02d}.sql'); open(fn, 'w', encoding='utf-8').write('\n'.join(buf)); files.append(fn); buf = []; size = 0
for t in ORDER:
    rows = rows_by_table.get(t, [])
    json.dump([{c: raw(r[c]) for c in cols[t]} for r in rows], open(os.path.join(JDIR, f'{ORDER.index(t):02d}_{t}.json'), 'w', encoding='utf-8'), ensure_ascii=False)
    head = f"insert into public.{t} ({','.join(cols[t])}) values\n"
    chunk = []
    for r in rows:
        line = '(' + ','.join(sql(r[c]) for c in cols[t]) + ')'
        if size + len(line.encode()) > 700_000 and chunk:
            buf.append(head + ',\n'.join(chunk) + ';'); flush(); chunk = []
        chunk.append(line); size += len(line.encode())
    if chunk: buf.append(head + ',\n'.join(chunk) + ';')
flush()
stats = {t: len(rows_by_table.get(t, [])) for t in ORDER}
stats.update(seed_files=len(files), segments_total=seg_total, hf_segments=hf_total, hf_segments_with_evidence=hf_linked,
             evidence_quotes_checked=len([x for x in quote_checks if x is not None]),
             evidence_quotes_verified=len([x for x in quote_checks if x]),
             evidence_without_quote=len([x for x in quote_checks if x is None]))
json.dump(stats, open(os.path.join(OUT, 'stats.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(json.dumps(stats, ensure_ascii=False, indent=1))
