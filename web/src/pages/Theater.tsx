import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import MapViewer, { Place } from '../components/MapViewer'
import { Label, Loading, ErrorNote } from '../components/Bits'
import { LABELS } from '../lib/labels'
type Any = Record<string, any>
const AUDIO_BASE = (import.meta.env.VITE_AUDIO_BASE as string | undefined) ?? '/audio/'
const estimate = (t: string) => Math.max(2.8, t.length * 0.13)

export default function Theater() {
  const { id } = useParams(); const [sp, setSp] = useSearchParams()
  const [d, setD] = useState<Any | null>(null); const [err, setErr] = useState<unknown>(null)
  const [idx, setIdx] = useState(0); const [playing, setPlaying] = useState(false); const [elapsed, setElapsed] = useState(0)
  const [showLabels, setShowLabels] = useState(false); const [panel, setPanel] = useState<null | 'history' | 'segment'>(null)
  const [notice, setNotice] = useState(true)
  const [view, setView] = useState<'art' | 'map'>('art')
  const audio = useRef<HTMLAudioElement>(null)

  useEffect(() => {
    Promise.all([
      supabase.from('works').select('*').eq('work_id', id!).single(),
      supabase.from('scenes').select('*').eq('work_id', id!).order('seq'),
      supabase.from('segments').select('*, segment_evidence(article_id,quote_text,quote_verified,articles(title_ko,date_original))').eq('work_id', id!).order('seq'),
      supabase.from('history_cards').select('*, card_evidence(article_id,quote_text,quote_verified,articles(title_ko,date_original))').eq('work_id', id!).order('seq'),
      supabase.from('characters').select('*').eq('work_id', id!),
      supabase.from('places').select('place_id,name_ko,name_hanja,image_x,image_y').eq('map_id', 'JJM-23'),
      supabase.from('maps').select('*').eq('map_id', 'JJM-23').single(),
    ]).then(([w, sc, sg, hc, ch, pl, mp]) => {
      const e = w.error || sc.error || sg.error || hc.error || ch.error || pl.error || mp.error; if (e) { setErr(e); return }
      setD({ work: w.data, scenes: sc.data, segments: sg.data, cards: hc.data, chars: ch.data, places: pl.data, map: mp.data })
    })
  }, [id])

  // 장면 순서대로 문장을 한 줄로 펼친다
  const flat = useMemo(() => {
    if (!d) return [] as Any[]
    const order = Object.fromEntries((d.scenes as Any[]).map((s, i) => [s.scene_id, i]))
    return [...(d.segments as Any[])].sort((a, b) => order[a.scene_id] - order[b.scene_id] || a.seq - b.seq)
  }, [d])
  useEffect(() => { // 딥링크 ?scene=S3
    const s = sp.get('scene'); if (!s || !flat.length) return
    const k = flat.findIndex(x => x.scene_id === s); if (k >= 0) { setIdx(k); setNotice(false) }
  }, [flat]) // eslint-disable-line

  const seg = flat[idx]; const scene = d && seg ? (d.scenes as Any[]).find(s => s.scene_id === seg.scene_id) : null
  const chars: Record<string, Any> = useMemo(() => Object.fromEntries(((d?.chars ?? []) as Any[]).map(c => [c.char_id, c])), [d])
  const dur = seg ? (seg.end_sec && seg.start_sec != null ? seg.end_sec - seg.start_sec : estimate(seg.text)) : 3
  const go = useCallback((k: number) => { setIdx(Math.max(0, Math.min(flat.length - 1, k))); setElapsed(0) }, [flat.length])

  useEffect(() => { // 재생: 음성이 있으면 음성으로, 없으면 글자 수로 시간을 잡는다
    if (!playing || !seg) return
    if (seg.audio_path && audio.current) {
      audio.current.src = AUDIO_BASE + seg.audio_path; audio.current.play().catch(() => setPlaying(false))
      const onEnd = () => (idx < flat.length - 1 ? go(idx + 1) : setPlaying(false))
      const el = audio.current; el.addEventListener('ended', onEnd); return () => { el.removeEventListener('ended', onEnd); el.pause() }
    }
    const t0 = performance.now() - elapsed * 1000
    const timer = setInterval(() => {
      const e = (performance.now() - t0) / 1000; setElapsed(e)
      if (e >= dur) { clearInterval(timer); if (idx < flat.length - 1) go(idx + 1); else setPlaying(false) }
    }, 100)
    return () => clearInterval(timer)
  }, [playing, idx]) // eslint-disable-line

  useEffect(() => { // 키보드: 스페이스 재생/정지, ←→ 이동, Esc 패널 닫기
    const h = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return
      if (e.key === ' ') { e.preventDefault(); setNotice(false); setPlaying(p => !p) }
      else if (e.key === 'ArrowRight') go(idx + 1); else if (e.key === 'ArrowLeft') go(idx - 1); else if (e.key === 'Escape') setPanel(null)
    }
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h)
  }, [idx, go])
  useEffect(() => { if (scene) setSp({ scene: scene.scene_id }, { replace: true }) }, [scene?.scene_id]) // eslint-disable-line

  if (err) return <div className="wrap section"><ErrorNote error={err} /></div>
  if (!d || !seg) return <div className="wrap section"><Loading /></div>
  const mc = d.work.raw?.map_context ?? {}
  const sceneStart = flat.findIndex(x => x.scene_id === seg.scene_id)
  const relatedCards = (d.cards as Any[]).filter(c => (c.used_in ?? []).includes(seg.seg_id))
  const speaker = chars[seg.speaker]

  return (
    <div className="theater">
      <div className="th-top">
        <Link to="/" className="brand" aria-label="홈으로"><img src="/seal.svg" alt="" style={{ width: 28, height: 28 }} /></Link>
        <div><h1>{d.work.title}</h1><span className="faint">{d.work.genre}</span></div>
        <span className="badge">역사 팩션 · 창작 인물 등장 · 기록 확인 가능</span>
        <span className="sp" />
        <label className="faint" style={{ display: 'flex', gap: 6, alignItems: 'center', cursor: 'pointer' }}>
          <input type="checkbox" checked={showLabels} onChange={e => setShowLabels(e.target.checked)} /> 문장 라벨 보기
        </label>
        <div className="seg-toggle" role="group" aria-label="배경 보기">
          <button aria-pressed={view === 'art'} onClick={() => setView('art')}>삽화</button>
          <button aria-pressed={view === 'map'} onClick={() => setView('map')}>고지도</button>
        </div>
        <button className="btn" onClick={() => setPanel(panel === 'history' ? null : 'history')}>이야기 뒤의 역사</button>
        <Link className="btn ghost" to={`/vault/${d.work.source_id}`}>원천스토리</Link>
      </div>
      <div className="th-body">
        <MapViewer dzi="/tiles/j172.dzi" places={d.places as Place[]} focusPlaceId={scene?.camera?.place_id ?? null}
          highlightIds={scene?.highlight_place_ids ?? []} mode={scene?.camera?.mode ?? 'overview'} />
        {(view === 'map' || !scene?.image_path) && <div className="map-credit">
          {d.map.attribution}<br />{mc.anachronism_notice_ko}{scene?.camera?.overlay_text_ko && <><br /><b>{scene.camera.overlay_text_ko}</b></>}
        </div>}

        <div className="art-backdrop" style={{ opacity: view === 'art' && scene?.image_path ? 1 : 0 }} />
        {(d.scenes as Any[]).filter(s => s.image_path).map(s => (
          <img key={s.scene_id} className="scene-art" src={'/' + s.image_path} alt={`${s.title} 장면 삽화(창작)`} aria-hidden={s.scene_id !== scene?.scene_id}
            style={{ opacity: view === 'art' && s.scene_id === scene?.scene_id ? 1 : 0 }} loading={s.scene_id === scene?.scene_id ? 'eager' : 'lazy'} />))}
        {view === 'art' && scene?.image_path && <div className="art-credit">{scene.image_credit}<br /><span className="faint">사료 이미지가 아닙니다</span></div>}

        <div className="stage">
          <div className="scene-card" aria-live="polite">
            <div className="meta"><span className="scene-title">{scene?.title}</span><span>{scene?.time_label}</span>{showLabels && <Label code={seg.label} />}</div>
            <button className="subtitle" onClick={() => { setPanel('segment'); setPlaying(false) }} title="이 문장의 근거와 창작 여부 보기">
              {speaker && speaker.char_type !== 'narrator' && <span className="speaker">{speaker.name}</span>}
              {seg.text}
            </button>
            <div className="progress" style={{ marginTop: 10 }}><i style={{ width: `${Math.min(100, (elapsed / dur) * 100)}%` }} /></div>
          </div>
          <div className="controls">
            <button className="btn" onClick={() => go(idx - 1)} aria-label="이전 문장">◀</button>
            <button className="btn primary" onClick={() => { setNotice(false); setPlaying(p => !p) }}>{playing ? '일시정지' : '재생'}</button>
            <button className="btn" onClick={() => go(idx + 1)} aria-label="다음 문장">▶</button>
            <span className="faint">{idx + 1} / {flat.length} · {seg.audio_path ? '음성: ElevenLabs로 생성' : '음성 준비 중(자막 재생)'}</span>
          </div>
          <nav className="timeline" aria-label="장면">
            {(d.scenes as Any[]).map(s => (
              <button key={s.scene_id} aria-current={s.scene_id === seg.scene_id} onClick={() => go(flat.findIndex(x => x.scene_id === s.scene_id))}>
                <b>{s.title}</b><br />{s.time_label}
              </button>))}
          </nav>
        </div>

        {panel === 'segment' && (
          <aside className="side" aria-label="문장 정보">
            <button className="btn close" onClick={() => setPanel(null)}>닫기</button>
            <h2>이 문장은</h2>
            <p className="faint">{scene?.title} · 문장 {idx - sceneStart + 1}</p>
            <div className="card"><p style={{ margin: 0 }}>{seg.text}</p></div>
            <div className="card"><Label code={seg.label} /> <b style={{ marginLeft: 6 }}>{LABELS[seg.label]?.name}</b><p className="muted" style={{ margin: '8px 0 0' }}>{LABELS[seg.label]?.desc}</p></div>
            {(seg.segment_evidence ?? []).length > 0 && <div className="card"><h3>사료 근거</h3>
              {seg.segment_evidence.map((e: Any, i: number) => <p key={i}><span className="hanja">「{e.quote_text}」</span><br /><Link to={`/archive/${e.article_id}`}>{e.articles?.title_ko}</Link> <span className="faint">{e.articles?.date_original}</span> {e.quote_verified && <span className="chip">원문 일치</span>}</p>)}</div>}
            {seg.consistent_with && <div className="card"><h3>기록과 맞춘 소문·전갈</h3><p className="muted">대사 자체는 창작이지만, 아래 기록과 어긋나지 않게 썼습니다.</p>
              {(seg.consistent_with as string[]).map(a => <div key={a}><Link to={`/archive/${a}`}>{a}</Link></div>)}</div>}
            {relatedCards.map(c => <div key={c.card_id} className="card"><h3><Label code={c.label} /> {c.title}</h3><p>{c.text}</p></div>)}
            {['FC', 'FD', 'FS'].includes(seg.label) && <p className="faint">창작의 범위는 <Link to={`/vault/${d.work.source_id}`}>원천스토리의 창작 가능 영역</Link>을 따릅니다.</p>}
            <p className="faint">AI 교차검토만 거친 정보이며, 연구자 검증 전입니다.</p>
          </aside>)}

        {panel === 'history' && (
          <aside className="side" aria-label="이야기 뒤의 역사">
            <button className="btn close" onClick={() => setPanel(null)}>닫기</button>
            <h2>이야기 뒤의 역사</h2>
            <p className="muted">이 작품이 출발한 기록입니다. 이야기 속 인물과 사건은 창작이며, 아래 카드만 사료에 근거합니다.</p>
            {(d.cards as Any[]).map(c => (
              <div key={c.card_id} className="card">
                <h3><Label code={c.label} /> {c.title}</h3><p>{c.text}</p>
                {(c.card_evidence ?? []).map((e: Any, i: number) => <p key={i} className="faint">{e.quote_text && <span className="hanja">「{e.quote_text}」 </span>}<Link to={`/archive/${e.article_id}`}>{e.articles?.title_ko ?? e.article_id}</Link> {e.quote_verified && '· 원문 일치'}</p>)}
              </div>))}
            <h3 style={{ marginTop: 20 }}>창작한 것</h3>
            <ul>{(d.work.creative_elements ?? []).map((x: string, i: number) => <li key={i}>{x}</li>)}</ul>
            {mc.village_notice_ko && <p className="faint">{mc.village_notice_ko}</p>}
          </aside>)}

        {notice && (
          <div className="notice-card" role="dialog" aria-modal="true" aria-label="작품 안내">
            <div className="inner">
              <img src="/seal.svg" alt="" style={{ width: 44, marginBottom: 16 }} />
              <h2>{d.work.title}</h2>
              <p className="muted">{d.work.disclaimer}</p>
              <p className="faint">문장을 누르면 그 문장이 기록인지 창작인지, 어떤 사료에 근거했는지 볼 수 있습니다. 스페이스로 재생·정지, ←→로 이동합니다.</p>
              <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
                <button className="btn primary" onClick={() => { setNotice(false); setPlaying(true) }}>이야기 시작</button>
                <button className="btn" onClick={() => { setNotice(false); setPanel('history') }}>기록 먼저 보기</button>
              </div>
            </div>
          </div>)}
        <audio ref={audio} preload="none" />
      </div>
    </div>
  )
}
