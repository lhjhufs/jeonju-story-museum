import { Link, useParams } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Loading, ErrorNote, Status, Highlight } from '../components/Bits'
import { RELEVANCE } from '../lib/labels'
type Any = Record<string, any>

export default function ArticlePage() {
  const { id } = useParams()
  const [a, setA] = useState<Any | null>(null); const [err, setErr] = useState<unknown>(null)
  useEffect(() => {
    setA(null)
    supabase.from('articles').select(`*, screenings(screening_id,relevance_code,relevance_reason,boundary_note,evidence_type,entity_type,actual_referent,research_status,screening_quotes(quote_text,verified_in_original)),
      event_sources(quote_text,events(event_id,title_ko,research_status)), source_articles(role,story_sources(source_id,title)),
      segment_evidence(seg_id,quote_text), card_evidence(card_id,work_id,quote_text)`).eq('article_id', id!).single()
      .then(({ data, error }) => { if (error) setErr(error); else setA(data) })
  }, [id])
  if (err) return <div className="wrap section"><ErrorNote error={err} /></div>
  if (!a) return <div className="wrap section"><Loading /></div>
  const quotes = [
    ...(a.screenings ?? []).flatMap((s: Any) => (s.screening_quotes ?? []).map((q: Any) => q.quote_text)),
    ...(a.event_sources ?? []).map((e: Any) => e.quote_text), ...(a.segment_evidence ?? []).map((e: Any) => e.quote_text), ...(a.card_evidence ?? []).map((e: Any) => e.quote_text),
  ].filter(Boolean)
  return (
    <div className="wrap section">
      <p className="faint"><Link to="/archive">사료 기록관</Link> / {a.article_id}</p>
      <h1>{a.title_ko}</h1>
      <p className="muted">{a.annals_name} · {a.king_name} · {a.date_original ?? '날짜 정보 없음'} · <a href={a.source_url} target="_blank" rel="noreferrer">조선왕조실록 공식 사이트에서 보기 ↗</a></p>
      <h2 style={{ marginTop: 28 }}>원문</h2>
      <p className="faint">강조된 부분은 AI 분석과 이야기에서 근거로 쓴 구절입니다. 국역문은 이용 조건이 확인되지 않아 싣지 않았습니다.</p>
      <div className="original"><Highlight text={a.original_text} quotes={quotes} /></div>
      <p className="faint" style={{ marginTop: 8 }}>{a.attribution} · {a.license}</p>

      {(a.screenings ?? []).map((s: Any) => (
        <div key={s.screening_id} className="card" style={{ marginTop: 24 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}><h3 style={{ margin: 0 }}>AI 지역 관련성 판정</h3><span className="chip ink">{s.relevance_code} {RELEVANCE[s.relevance_code]}</span><Status value={s.research_status} /></div>
          <p style={{ marginTop: 12 }}>{s.relevance_reason}</p>
          {s.boundary_note && <p className="muted" style={{ fontSize: '.92rem' }}>경계 판단: {s.boundary_note}</p>}
          <p className="faint">근거 유형: {s.evidence_type} · 가리키는 대상: {s.actual_referent ?? s.entity_type}</p>
        </div>))}

      {((a.event_sources ?? []).length > 0 || (a.source_articles ?? []).length > 0) && (
        <div className="card" style={{ marginTop: 24 }}>
          <h3>이 기사가 쓰인 곳</h3>
          <ul>
            {(a.event_sources ?? []).map((e: Any, i: number) => <li key={'e' + i}>사건 후보: {e.events?.title_ko} <Status value={e.events?.research_status} /></li>)}
            {(a.source_articles ?? []).map((s: Any, i: number) => <li key={'s' + i}>소재: <Link to={`/vault/${s.story_sources?.source_id}`}>{s.story_sources?.title}</Link> <span className="faint">({s.role})</span></li>)}
            {(a.card_evidence ?? []).length > 0 && <li>작품: <Link to={`/theater/${a.card_evidence[0].work_id}`}>역사극장의 ‘이야기 뒤의 역사’ 카드</Link></li>}
          </ul>
        </div>)}
    </div>
  )
}
