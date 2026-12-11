import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import StoryMap, { Cue, Cues, Insets, Marker, Place } from '../components/StoryMap'
import { Label, Status, ErrorNote } from '../components/Bits'
import { LABELS, citeArticle } from '../lib/labels'
import { IPrev, INext, IPlay, IPause, ISound, IMute, IClose, IShare, IChevL, IChevR } from '../components/Icons'
type Any = Record<string, any>

const AUDIO_BASE = (import.meta.env.VITE_AUDIO_BASE as string | undefined) ?? '/audio/'
const estimate = (t: string) => Math.max(2.8, t.length * 0.13)
const OVERVIEW: Cue = { cam: { x: 1270, y: 1450, z: 2.4 } }
const KIND_NAME: Record<string, string> = { recorded: '기록에 나오는 장소', inferred: '추론으로 연결한 장소', unmapped: '장소 미기록', real: '지도 표기 장소', fictional: '가상 위치', uncertain: '관계 미확인', estimated: '추정' }
const store = { get: (k: string) => { try { return localStorage.getItem(k) } catch { return null } }, set: (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* 저장소를 쓸 수 없는 환경 */ } } }

function useWidth() {
  const [w, setW] = useState(window.innerWidth)
  useEffect(() => { const h = () => setW(window.innerWidth); window.addEventListener('resize', h); return () => window.removeEventListener('resize', h) }, [])
  return w
}
const splitTitle = (t: string) => { const [a, ...b] = t.split(' — '); return { main: a, sub: b.join(' — ') } }

export default function Atlas() {
  const { id: playId } = useParams(); const [sp, setSp] = useSearchParams(); const nav = useNavigate()
  const width = useWidth(); const mobile = width < 720
  const [base, setBase] = useState<Any | null>(null); const [err, setErr] = useState<unknown>(null)
  const [tab, setTab] = useState<'stories' | 'places' | 'about'>('stories')
  const [panelOpen, setPanelOpen] = useState(!mobile)
  const cardRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    Promise.all([
      supabase.from('story_sources').select('source_id,title,one_line,atlas,research_status,works!works_source_id_fkey(work_id,title,genre)').order('source_id'),
      supabase.from('segments').select('work_id'),
      supabase.from('places').select('place_id,name_ko,name_hanja,image_x,image_y').eq('map_id', 'JJM-23'),
      supabase.from('maps').select('*').eq('map_id', 'JJM-23').single(),
    ]).then(([s, g, p, m]) => {
      const e = s.error || g.error || p.error || m.error; if (e) { setErr(e); return }
      setBase({ sources: s.data, places: p.data, map: m.data, withScript: new Set((g.data ?? []).map((x: Any) => x.work_id)) })
    })
  }, [])

  const sources = useMemo(() => ((base?.sources ?? []) as Any[]).filter(s => s.atlas).sort((a, b) => a.atlas.year - b.atlas.year || a.source_id.localeCompare(b.source_id)), [base])
  const placeById = useMemo(() => Object.fromEntries(((base?.places ?? []) as Any[]).map(p => [p.place_id, p])), [base])
  const playable = (s: Any) => (s.works ?? []).find((w: Any) => base?.withScript?.has(w.work_id))

  if (err) return <div className="wrap section"><ErrorNote error={err} /></div>
  return playId
    ? <Play key={playId} id={playId} base={base} mobile={mobile} panelOpen={panelOpen} setPanelOpen={setPanelOpen} cardRef={cardRef} onExit={(sid: string) => nav(`/?s=${sid}`)} />
    : <Browse {...{ base, sources, placeById, playable, tab, setTab, sp, setSp, mobile, panelOpen, setPanelOpen, cardRef, nav }} />
}

/* ───────────── 첫 화면: 이야기 지도 ───────────── */
function Browse({ base, sources, placeById, playable, tab, setTab, sp, setSp, mobile, panelOpen, setPanelOpen, cardRef, nav }: Any) {
  const selS: string | null = sp.get('s'); const selP: string | null = sp.get('p')
  const src = sources.find((s: Any) => s.source_id === selS)
  const placeId: string | null = src?.atlas.place.place_id ?? selP
  const plc = placeId ? placeById[placeId] : null
  const select = (q: Record<string, string>) => setSp(q, { replace: false })
  useEffect(() => { if (mobile && (selS || selP)) setPanelOpen(false) }, [selS, selP, mobile]) // eslint-disable-line

  // 장소별로 이야기 묶기 → 지도 표식
  const groups = useMemo(() => {
    const g: Record<string, Any[]> = {}
    for (const s of sources) { const pid = s.atlas.place.place_id; if (pid) (g[pid] ??= []).push(s) }
    return g
  }, [sources])
  const markers: Marker[] = useMemo(() => Object.entries(groups).flatMap(([pid, list]) => {
    const p = placeById[pid]; if (!p?.image_x) return []
    return [{ id: pid, x: +p.image_x, y: +p.image_y, label: p.name_ko, count: list.length, active: pid === placeId }]
  }), [groups, placeById, placeId])

  const cues: Cues | null = useMemo(() => plc ? { points: { sel: { x: +plc.image_x, y: +plc.image_y, label: src ? src.atlas.place.label : plc.name_ko, kind: src?.atlas.place.kind ?? 'recorded', note: src?.atlas.place.note } }, cues: {} } : null, [plc, src])
  const cue: Cue = useMemo(() => plc ? { cam: { x: +plc.image_x, y: +plc.image_y, z: 3.6 }, pin: 'sel' } : OVERVIEW, [plc])
  const cardOpen = true
  const insets: Insets = mobile ? { left: 0, right: 0, top: 56, bottom: Math.round(window.innerHeight * 0.48) } : { left: panelOpen ? 372 : 16, right: cardOpen ? 500 : 72, top: 16, bottom: 100 }
  const eras = useMemo(() => { const m: Record<string, Any[]> = {}; for (const s of sources) (m[s.atlas.era_label] ??= []).push(s); return Object.entries(m) }, [sources])

  return (
    <div className="atlas">
      {base && <StoryMap places={base.places as Place[]} cues={cues} cue={cue} markers={markers} onMarker={(pid) => { const l = groups[pid]; select(l.length === 1 ? { s: l[0].source_id } : { p: pid }) }} insets={insets} cardRef={cardRef} />}
      {(!panelOpen || mobile) && <Brand floating />}
      <MapCredit map={base?.map} left={insets.left} />

      <aside className={`lpanel ${panelOpen ? '' : 'closed'}`} aria-label="이야기 목록">
        <Brand />
        <div className="tabs" role="tablist">
          {([['stories', '이야기', '原'], ['places', '장소', '所'], ['about', '소개', '書']] as const).map(([k, l, h]) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => { setTab(k); setPanelOpen(true) }}><span className="hz">{h}</span>{l}</button>))}
        </div>
        {tab === 'stories' && <div className="lp-body">
          <div className="lp-head"><h2>이야기</h2><p>조선왕조실록의 전주 기록에서 출발한 이야기들입니다. 지도의 표식이나 목록을 눌러 보세요.</p></div>
          {eras.map(([era, list]) => <div key={era}>
            <div className="era">{era}</div>
            {list.map((s: Any) => { const t = splitTitle(s.title); const w = playable(s)
              return <button key={s.source_id} className={`li ${selS === s.source_id ? 'on' : ''}`} onClick={() => select({ s: s.source_id })}>
                <span className="yr">{s.atlas.year}</span>
                <span className="li-t"><b>{t.main}</b><small>{s.atlas.place.label}{w ? ' · ▶ 극장' : ' · 작품 제작 예정'}</small></span>
              </button> })}
          </div>)}
        </div>}
        {tab === 'places' && <div className="lp-body">
          <div className="lp-head"><h2>장소</h2><p>고지도에 표기된 장소와 그곳에 얽힌 이야기입니다. 고지도는 이야기 속 시대보다 후대에 그려졌을 수 있습니다.</p></div>
          {Object.entries(groups).map(([pid, list]) => <button key={pid} className={`li ${placeId === pid ? 'on' : ''}`} onClick={() => select({ p: pid })}>
            <span className="yr pl">{list.length}</span><span className="li-t"><b>{placeById[pid]?.name_hanja} {placeById[pid]?.name_ko}</b><small>{list.map((s: Any) => splitTitle(s.title).main).join(' · ')}</small></span></button>)}
          <div className="era">장소 미기록</div>
          {sources.filter((s: Any) => !s.atlas.place.place_id).map((s: Any) => <button key={s.source_id} className="li" onClick={() => select({ s: s.source_id })}>
            <span className="yr pl">–</span><span className="li-t"><b>{splitTitle(s.title).main}</b><small>전주 안 구체 장소가 기록되지 않음</small></span></button>)}
        </div>}
        {tab === 'about' && <div className="lp-body"><About /></div>}
        <Legend />
        <button className="lp-toggle" onClick={() => setPanelOpen(!panelOpen)} aria-label={panelOpen ? '목록 접기' : '목록 펼치기'}>{panelOpen ? <IChevL size={18} /> : <IChevR size={18} />}</button>
      </aside>

      <section ref={cardRef} className={`rcard ${src || selP ? '' : 'empty'}`} aria-live="polite">
        {src ? <StoryCard s={src} play={playable(src)} onPlay={(w: string) => nav(`/play/${w}`)} onClose={() => select({})} />
          : selP && groups[selP] ? <PlaceCard p={placeById[selP]} list={groups[selP]} playable={playable} onPick={(sid: string) => select({ s: sid })} onClose={() => select({})} />
          : <Welcome n={sources.length} works={sources.filter(playable).length} />}
      </section>

      <StoryTimeline sources={sources} eras={eras} selS={selS} mobile={mobile} left={insets.left} playable={playable}
        onPick={(sid: string) => select({ s: sid })} onPlay={(w: string) => nav(`/play/${w}`)} />
    </div>
  )
}

/** 첫 화면 아래 '이야기 연표': 시대별 색 띠 위에 이야기를 점으로 찍는다 */
function StoryTimeline({ sources, eras, selS, mobile, left, playable, onPick, onPlay }: Any) {
  const i = sources.findIndex((s: Any) => s.source_id === selS); const cur = i >= 0 ? sources[i] : null
  const step = (d: number) => { const n = i < 0 ? (d > 0 ? 0 : sources.length - 1) : Math.max(0, Math.min(sources.length - 1, i + d)); onPick(sources[n].source_id) }
  const w = cur ? playable(cur) : null
  return <div className="pbar tl" style={mobile ? undefined : { left, right: 16 }}>
    <div className="pb-yr"><b>{cur ? cur.atlas.reign : '이야기 연표'}</b><small>{cur ? cur.atlas.span ?? cur.atlas.year : `${sources[0]?.atlas.year ?? ''}–${sources[sources.length - 1]?.atlas.year ?? ''}`}</small></div>
    <div className="pb-track">
      <div className="bands big">{eras.map(([era, list]: [string, Any[]]) => <span key={era} style={{ flex: list.length }} className={cur?.atlas.era_label === era ? 'on' : ''}>{era}</span>)}</div>
      <div className="tl-dots">{eras.map(([era, list]: [string, Any[]]) => <div key={era} style={{ flex: list.length }} className="tl-era">
        {list.map((s: Any) => <button key={s.source_id} className={`tl-dot ${s.source_id === selS ? 'on' : ''} ${playable(s) ? 'has-work' : ''}`} onClick={() => onPick(s.source_id)} title={`${s.atlas.year} ${s.title.split(' — ')[0]}`} aria-label={`${s.atlas.year}년 ${s.title.split(' — ')[0]}`}>
          <i /><span>{s.atlas.year}</span></button>)}</div>)}</div>
    </div>
    <div className="pb-btns">
      <button onClick={() => step(-1)} aria-label="이전 이야기" title="이전 이야기"><IPrev /></button>
      <button className="pp" disabled={!w} onClick={() => w && onPlay(w.work_id)} aria-label={w ? `「${w.title}」 보기` : '극장 작품 없음'} title={w ? `「${w.title}」 보기` : '이 이야기는 작품 제작 예정입니다'}><IPlay size={24} /></button>
      <button onClick={() => step(1)} aria-label="다음 이야기" title="다음 이야기"><INext /></button>
    </div>
  </div>
}

function Brand({ floating = false }: { floating?: boolean }) {
  return <Link to="/" className={floating ? 'brand-float' : 'brand-head'} aria-label="전주 이야기 박물관 처음으로"><img src="/seal.svg" alt="" /><span><b>전주 이야기 박물관</b><small>Jeonju Story Museum</small></span></Link>
}
function MapCredit({ map, left }: { map: Any | null; left: number }) {
  return <div className="map-credit2" style={{ left: left + 12 }}>{map?.attribution} · 지도는 이야기 속 시대보다 후대에 그려졌을 수 있습니다.</div>
}
function Legend() {
  return <div className="legend2"><span><i className="lg real" />기록에 나오는 장소</span><span><i className="lg inferred" />추론·관계 미확인</span><span><i className="lg fictional" />이야기 속 가상 위치</span><span><i className="lg estimated" />추정</span></div>
}
function Welcome({ n, works }: { n: number; works: number }) {
  return <div className="card-in">
    <div className="kicker">전주 · 조선왕조실록</div>
    <h2 className="ct">기록 사이에서 찾은 전주의 이야기</h2>
    <p>실록의 전주 기록에서 <b>원천스토리 {n}편</b>을 찾았고, 그중 <b>{works}편</b>은 역사극장에서 볼 수 있습니다. 왼쪽 목록이나 지도의 표식을 눌러 이야기를 고르세요.</p>
    <p className="faint">이야기 속 인물과 장면은 창작이며, 무엇이 기록이고 무엇이 상상인지는 문장마다 구분해 보여 줍니다. AI가 찾은 내용은 연구자 검토 전입니다.</p>
  </div>
}
function About() {
  return <div className="about2">
    <div className="lp-head"><h2>소개</h2></div>
    <p>전주 이야기 박물관은 조선왕조실록의 전주 기록에서 이야기의 씨앗(원천스토리)을 찾고, 기록과 창작을 구분한 채 역사 팩션으로 펼쳐 보이는 창작 지원 플랫폼입니다.</p>
    <ul>
      <li><Link to="/vault">원천스토리 저장고</Link> · 이야기 소재와 창작 가능 영역</li>
      <li><Link to="/archive">사료 기록관</Link> · 근거가 된 실록 원문</li>
      <li><Link to="/about">이용 조건과 출처</Link></li>
    </ul>
    <p className="faint">사료: 조선왕조실록 원문(태조~철종, 공공누리 제1유형). 고지도: 국립전주박물관 〈전주부지도〉(전주 172, 공공누리 제1유형). 음성: ElevenLabs로 생성. 삽화: Google Flow로 생성(창작).</p>
  </div>
}
function Quote({ q }: { q: Any }) {
  if (!q) return null
  return <figure className="quote2"><blockquote className="hanja">「{q.text}」</blockquote>
    <figcaption><Link to={`/archive/${q.article_id}`}>{citeArticle(q.article_id)}</Link> · <a href={`https://sillok.history.go.kr/id/${q.article_id}`} target="_blank" rel="noreferrer">실록 원문</a></figcaption></figure>
}
function share() { try { navigator.clipboard?.writeText(location.href) } catch { /* 복사할 수 없는 환경 */ } }
function CardTop({ kicker, onClose }: { kicker: string; onClose: () => void }) {
  return <div className="card-top"><span className="kicker"><i className="kdot" />{kicker}</span><span className="sp" />
    <button className="ico" onClick={share} aria-label="이 이야기 주소 복사" title="주소 복사"><IShare size={18} /></button>
    <button className="ico" onClick={onClose} aria-label="닫기" title="닫기"><IClose size={18} /></button></div>
}
function StoryCard({ s, play, onPlay, onClose }: Any) {
  const t = splitTitle(s.title); const a = s.atlas
  return <div className="card-in">
    <CardTop kicker={a.era_label} onClose={onClose} />
    <div className="big-yr">{a.span ?? a.year}<small>{a.reign}</small></div>
    <h2 className="ct">{t.main}</h2>
    {t.sub && <p className="csub">{t.sub}</p>}
    <p className="cplace"><b>{a.place.label}</b> <span className={`chip k-${a.place.kind}`}>{KIND_NAME[a.place.kind]}</span></p>
    <p>{s.one_line}</p>
    <Quote q={a.quote} />
    <p className="faint small">{a.place.note}</p>
    <div className="card-actions">
      {play ? <button className="btn primary" onClick={() => onPlay(play.work_id)}>▶ 「{play.title}」 보기</button>
        : <span className="chip">작품 제작 예정 · 원천스토리만 공개</span>}
      <Link className="btn ghost" to={`/vault/${s.source_id}`}>원천스토리 자세히</Link>
    </div>
    <div className="card-foot"><Status value={s.research_status} /></div>
  </div>
}
function PlaceCard({ p, list, playable, onPick, onClose }: Any) {
  return <div className="card-in">
    <CardTop kicker="장소" onClose={onClose} />
    <h2 className="ct">{p.name_hanja} {p.name_ko}</h2>
    <p className="faint small">고지도(전주 172)에 표기된 장소입니다. 이 장소에 얽힌 이야기 {list.length}편.</p>
    {list.map((s: Any) => <button key={s.source_id} className="li in-card" onClick={() => onPick(s.source_id)}>
      <span className="yr">{s.atlas.year}</span><span className="li-t"><b>{splitTitle(s.title).main}</b><small>{KIND_NAME[s.atlas.place.kind]}{playable(s) ? ' · ▶ 극장' : ''}</small></span></button>)}
  </div>
}

/* ───────────── 역사극장(지도 위 재생) ───────────── */
function Play({ id, base, mobile, panelOpen, setPanelOpen, cardRef, onExit }: Any) {
  const [sp, setSp] = useSearchParams()
  const [d, setD] = useState<Any | null>(null); const [err, setErr] = useState<unknown>(null)
  const [idx, setIdx] = useState(0); const [playing, setPlaying] = useState(false); const [elapsed, setElapsed] = useState(0)
  const [muted, setMuted] = useState(false); const [ev, setEv] = useState(false); const [ptab, setPtab] = useState<'scenes' | 'history'>('scenes')
  const [notice, setNotice] = useState(!sp.get('scene')); const [intro, setIntro] = useState<string | null>(null)
  const audio = useRef<HTMLAudioElement>(null)
  const resumeKey = `jsm:resume:${id}`

  useEffect(() => {
    Promise.all([
      supabase.from('works').select('*, story_sources!works_source_id_fkey(atlas)').eq('work_id', id).single(),
      supabase.from('scenes').select('*').eq('work_id', id).order('seq'),
      supabase.from('segments').select('*, segment_evidence(article_id,quote_text,quote_verified,articles(title_ko,date_original))').eq('work_id', id).order('seq'),
      supabase.from('history_cards').select('*, card_evidence(article_id,quote_text,quote_verified,articles(title_ko,date_original))').eq('work_id', id).order('seq'),
      supabase.from('characters').select('*').eq('work_id', id),
    ]).then(([w, sc, sg, hc, ch]) => {
      const e = w.error || sc.error || sg.error || hc.error || ch.error; if (e) { setErr(e); return }
      setD({ work: w.data, scenes: sc.data, segments: sg.data, cards: hc.data, chars: ch.data })
    })
  }, [id])

  const flat = useMemo(() => {
    if (!d) return [] as Any[]
    const order = Object.fromEntries((d.scenes as Any[]).map((s, i) => [s.scene_id, i]))
    return [...(d.segments as Any[])].sort((a, b) => order[a.scene_id] - order[b.scene_id] || a.seq - b.seq)
  }, [d])
  useEffect(() => { const s = sp.get('scene'); if (!s || !flat.length) return; const k = flat.findIndex(x => x.scene_id === s); if (k >= 0) setIdx(k) }, [flat]) // eslint-disable-line
  const seg = flat[idx]; const scene = d && seg ? (d.scenes as Any[]).find(s => s.scene_id === seg.scene_id) : null
  const chars: Record<string, Any> = useMemo(() => Object.fromEntries(((d?.chars ?? []) as Any[]).map(c => [c.char_id, c])), [d])
  const cues = (d?.work?.map_cues ?? null) as Cues | null
  const cue = useMemo(() => { if (!cues) return OVERVIEW; let c: Cue | null = null; for (let i = 0; i <= idx && i < flat.length; i++) { const k = cues.cues[flat[i].seg_id]; if (k) c = k } return c ?? OVERVIEW }, [cues, flat, idx])
  const dur = seg ? (seg.end_sec && seg.start_sec != null ? seg.end_sec - seg.start_sec : estimate(seg.text)) : 3
  const go = useCallback((k: number) => { setIdx(Math.max(0, Math.min(flat.length - 1, k))); setElapsed(0); setEv(false) }, [flat.length])

  useEffect(() => { if (scene) { setSp({ scene: scene.scene_id }, { replace: true }); if (idx > 0) store.set(resumeKey, String(idx)) } }, [scene?.scene_id, idx]) // eslint-disable-line
  useEffect(() => { // 장면이 바뀌면 삽화를 잠깐 크게
    if (!scene?.image_path || notice) return
    setIntro(scene.scene_id); const t = setTimeout(() => setIntro(null), 2600); return () => clearTimeout(t)
  }, [scene?.scene_id, notice]) // eslint-disable-line
  useEffect(() => { if (audio.current) audio.current.muted = muted }, [muted])
  useEffect(() => { // 재생: 음성이 있으면 음성으로, 없으면 글자 수로
    if (!playing || !seg) return
    if (seg.audio_path && audio.current) {
      audio.current.src = AUDIO_BASE + seg.audio_path; audio.current.muted = muted; audio.current.play().catch(() => setPlaying(false))
      const onEnd = () => (idx < flat.length - 1 ? go(idx + 1) : setPlaying(false))
      const el = audio.current; el.addEventListener('ended', onEnd); return () => { el.removeEventListener('ended', onEnd); el.pause() }
    }
    const t0 = performance.now() - elapsed * 1000
    const timer = setInterval(() => { const e = (performance.now() - t0) / 1000; setElapsed(e); if (e >= dur) { clearInterval(timer); if (idx < flat.length - 1) go(idx + 1); else setPlaying(false) } }, 100)
    return () => clearInterval(timer)
  }, [playing, idx]) // eslint-disable-line
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return
      if (e.key === ' ') { e.preventDefault(); setNotice(false); setPlaying(p => !p) } else if (e.key === 'ArrowRight') go(idx + 1); else if (e.key === 'ArrowLeft') go(idx - 1); else if (e.key === 'Escape') setEv(false)
    }
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h)
  }, [idx, go])

  if (err) return <div className="wrap section"><ErrorNote error={err} /></div>
  const insets: Insets = mobile ? { left: 0, right: 0, top: 56, bottom: Math.round(window.innerHeight * 0.52) } : { left: panelOpen ? 372 : 16, right: 500, top: 16, bottom: 100 }
  const resume = +(store.get(resumeKey) ?? 0)
  const resumeScene = resume > 0 && flat[resume] ? (d?.scenes as Any[] ?? []).find(s => s.scene_id === flat[resume].scene_id) : null
  const atlas = d?.work?.story_sources?.atlas
  const pt = cue?.pin ? cues?.points[cue.pin] : undefined; const rt = cue?.route ? cues?.route : undefined
  const speaker = seg ? chars[seg.speaker] : null
  const sceneImg = scene?.image_path ? '/' + scene.image_path : null
  const bands = (d?.scenes as Any[] ?? []).map(s => ({ s, n: flat.filter(x => x.scene_id === s.scene_id).length }))

  return (
    <div className="atlas play">
      {base && <StoryMap places={base.places as Place[]} cues={cues} cue={cue} insets={insets} cardRef={cardRef} />}
      {(!panelOpen || mobile) && <Brand floating />}
      <MapCredit map={base?.map} left={insets.left} />
      {intro && sceneImg && <button className="scene-intro2" style={{ left: insets.left, right: insets.right }} onClick={() => setIntro(null)} aria-label="삽화 닫기">
        <img src={sceneImg} alt={`${scene?.title} 장면 삽화(창작)`} /><span className="cr">{scene?.image_credit} · 사료 이미지가 아닙니다</span></button>}

      <aside className={`lpanel ${panelOpen ? '' : 'closed'}`} aria-label="작품 정보">
        <Brand />
        {d && <div className="lp-body">
          <div className="lp-head">
            <div className="kicker">역사극장 · {atlas?.era_label}</div>
            <h2>{d.work.title}</h2>
            <p>{d.work.genre}</p>
            <span className="badge">역사 팩션 · 창작 인물 등장 · 기록 확인 가능</span>
          </div>
          <div className="lp-btns">
            <button className="btn primary" onClick={() => { setNotice(false); if (resumeScene) go(resume); setPlaying(true) }}>▶ {resumeScene ? `「${resumeScene.title}」부터 이어 보기` : '이야기 시작'}</button>
            {resumeScene && <button className="linkish" onClick={() => { setNotice(false); go(0); setPlaying(true) }}>처음부터 보기</button>}
          </div>
          <div className="seg-tabs"><button aria-pressed={ptab === 'scenes'} onClick={() => setPtab('scenes')}>장면</button><button aria-pressed={ptab === 'history'} onClick={() => setPtab('history')}>이야기 뒤의 역사</button></div>
          {ptab === 'scenes' ? (d.scenes as Any[]).map((s, i) => (
            <button key={s.scene_id} className={`li ${s.scene_id === seg?.scene_id ? 'on' : ''}`} onClick={() => go(flat.findIndex(x => x.scene_id === s.scene_id))}>
              <span className="yr">{i === 0 ? '序' : i}</span><span className="li-t"><b>{s.title}</b><small>{s.time_label}</small></span></button>))
            : <div className="hist">
              <p className="muted small">이 작품이 출발한 기록입니다. 이야기 속 인물과 사건은 창작이며, 아래 카드만 사료에 근거합니다.</p>
              {(d.cards as Any[]).map(c => <div key={c.card_id} className="hcard"><h3><Label code={c.label} /> {c.title}</h3><p>{c.text}</p>
                {(c.card_evidence ?? []).map((e: Any, i: number) => <p key={i} className="faint small">{e.quote_text && <span className="hanja">「{e.quote_text}」 </span>}<Link to={`/archive/${e.article_id}`}>{citeArticle(e.article_id)}</Link></p>)}</div>)}
              <h3>창작한 것</h3><ul className="small">{(d.work.creative_elements ?? []).map((x: string, i: number) => <li key={i}>{x}</li>)}</ul>
            </div>}
          <Link className="linkish" to={`/vault/${d.work.source_id}`}>원천스토리 보기</Link>
        </div>}
        <Legend />
        <button className="lp-toggle" onClick={() => setPanelOpen(!panelOpen)} aria-label={panelOpen ? '목록 접기' : '목록 펼치기'}>{panelOpen ? <IChevL size={18} /> : <IChevR size={18} />}</button>
      </aside>

      <section ref={cardRef} className="rcard play-card" aria-live="polite">
        {seg && scene && <div className="card-in">
          <CardTop kicker={`${scene.title} · ${idx - flat.findIndex(x => x.scene_id === scene.scene_id) + 1}`} onClose={() => d && onExit(d.work.source_id)} />
          <p className="ctime">{scene.time_label}</p>
          {sceneImg && <figure className="scard-img"><img src={sceneImg} alt={`${scene.title} 장면 삽화(창작)`} /><figcaption>AI 생성 삽화 · 창작</figcaption></figure>}
          {cue.bubble?.text && <p className="memo">{cue.bubble.text}</p>}
          <p className="line">{speaker && speaker.char_type !== 'narrator' && <b className="speaker">{speaker.name}</b>}{seg.text}</p>
          <div className="progress"><i style={{ width: `${Math.min(100, (elapsed / dur) * 100)}%` }} /></div>
          <button className="ev-toggle" onClick={() => { setEv(!ev); setPlaying(false) }} aria-expanded={ev}><Label code={seg.label} /> {LABELS[seg.label]?.name} · {ev ? '근거 닫기' : '이 문장의 근거 보기'}</button>
          {ev && <div className="ev">
            <p className="muted small">{LABELS[seg.label]?.desc}</p>
            {(seg.segment_evidence ?? []).map((e: Any, i: number) => <p key={i} className="small"><span className="hanja">「{e.quote_text}」</span><br /><Link to={`/archive/${e.article_id}`}>{citeArticle(e.article_id)}</Link> {e.quote_verified && <span className="chip">원문 일치</span>}</p>)}
            {seg.consistent_with && <p className="small">대사 자체는 창작이지만 다음 기록과 어긋나지 않게 썼습니다: {(seg.consistent_with as string[]).map(a => <Link key={a} to={`/archive/${a}`} style={{ marginRight: 6 }}>{citeArticle(a)}</Link>)}</p>}
            {pt && <p className="small"><b>지도: {pt.label}</b> <span className="chip">{KIND_NAME[pt.kind]}</span><br /><span className="muted">{pt.note}</span></p>}
            {rt && <p className="small"><b>{rt.label}</b><br /><span className="muted">{rt.note}</span></p>}
            <p className="faint small">AI 교차검토만 거친 정보이며, 연구자 검증 전입니다.</p>
          </div>}
          <p className="faint small">{idx + 1} / {flat.length} · {seg.audio_path ? '음성: ElevenLabs로 생성' : '음성 준비 중(자막 재생)'}</p>
        </div>}
      </section>

      <div className="pbar" style={mobile ? undefined : { left: insets.left, right: 16 }}>
        <div className="pb-yr"><b>{atlas?.reign ?? ''}</b><small>{atlas?.year ?? ''}</small></div>
        <div className="pb-track" aria-label="장면 진행">
          <div className="bands big">{bands.map(({ s, n }, k) => <button key={s.scene_id} style={{ flex: n }} className={s.scene_id === seg?.scene_id ? 'on' : ''} title={s.title} onClick={() => go(flat.findIndex(x => x.scene_id === s.scene_id))}>{k === 0 ? '序' : `${k}. ${s.title}`}</button>)}</div>
          <div className="dots">{flat.map((x, i) => <button key={x.seg_id} className={i === idx ? 'on' : i < idx ? 'done' : ''} onClick={() => go(i)} aria-label={`${i + 1}번째 문장`} />)}</div>
        </div>
        <div className="pb-btns">
          <button onClick={() => go(idx - 1)} aria-label="이전 문장" title="이전 문장"><IPrev /></button>
          <button className="pp" onClick={() => { setNotice(false); setPlaying(p => !p) }} aria-label={playing ? '일시정지' : '재생'}>{playing ? <IPause size={22} /> : <IPlay size={24} />}</button>
          <button onClick={() => go(idx + 1)} aria-label="다음 문장" title="다음 문장"><INext /></button>
          <button onClick={() => setMuted(!muted)} aria-label={muted ? '소리 켜기' : '소리 끄기'} title={muted ? '소리 켜기' : '소리 끄기'}>{muted ? <IMute /> : <ISound />}</button>
          <button onClick={() => d && onExit(d.work.source_id)} aria-label="극장 나가기" title="극장 나가기"><IClose /></button>
        </div>
      </div>

      {notice && d && <div className="notice-card" role="dialog" aria-modal="true" aria-label="작품 안내"><div className="inner">
        <img src="/seal.svg" alt="" style={{ width: 44, marginBottom: 16 }} />
        <h2>{d.work.title}</h2><p className="muted">{d.work.disclaimer}</p>
        <p className="faint">오른쪽 카드에서 문장마다 기록인지 창작인지, 어떤 사료에 근거했는지 볼 수 있습니다. 스페이스로 재생·정지, ←→로 이동합니다.</p>
        <div style={{ display: 'flex', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
          <button className="btn primary" onClick={() => { setNotice(false); if (resumeScene) go(resume); setPlaying(true) }}>{resumeScene ? `「${resumeScene.title}」부터 이어 보기` : '이야기 시작'}</button>
          {resumeScene && <button className="btn" onClick={() => { setNotice(false); go(0); setPlaying(true) }}>처음부터</button>}
          <button className="btn ghost" onClick={() => { setNotice(false); setPtab('history'); setPanelOpen(true) }}>기록 먼저 보기</button>
        </div></div></div>}
      <audio ref={audio} preload="none" />
    </div>
  )
}
