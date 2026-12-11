import { Link, useParams } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Loading, ErrorNote, Status } from '../components/Bits'
import { stripCode } from '../lib/labels'

type Any = Record<string, any>
const asList = (v: any): string[] => Array.isArray(v) ? v.map(x => typeof x === 'string' ? x : (x.name ?? x.text ?? JSON.stringify(x))) : []

export default function SourceDetail() {
  const { id } = useParams()
  const [s, setS] = useState<Any | null>(null); const [err, setErr] = useState<unknown>(null)
  const [children, setChildren] = useState<Any[]>([])
  useEffect(() => {
    setS(null)
    supabase.from('story_sources').select(`*, works!works_source_id_fkey(work_id,title,content_status,genre),
      source_articles(article_id,role,seq,articles(title_ko,date_original,annals_name,source_url)),
      source_events(seq,events(event_id,title_ko,summary_ko,occurred_text_original,research_status,event_sources(article_id,quote_text,quote_verified)))`)
      .eq('source_id', id!).single().then(({ data, error }) => { if (error) setErr(error); else setS(data) })
    supabase.from('story_sources').select('source_id,title,one_line').eq('parent_source_id', id!).then(({ data }) => setChildren(data ?? []))
  }, [id])
  if (err) return <div className="wrap section"><ErrorNote error={err} /></div>
  if (!s) return <div className="wrap section"><Loading /></div>
  const arts = [...(s.source_articles ?? [])].sort((a: Any, b: Any) => (a.seq ?? 0) - (b.seq ?? 0))
  const evs = [...(s.source_events ?? [])].sort((a: Any, b: Any) => a.seq - b.seq).map((x: Any) => x.events)

  const exportPackage = () => {
    const lines = [
      `# 창작자 소재 패키지 — ${s.title}`, `소재 ID: ${s.source_id} · 상태: AI 후보(연구자 검토 전)`, '',
      `## 한 줄 요약`, s.one_line ?? '', '', `## 핵심 갈등`, s.core_conflict ?? '', '',
      `## 사실 근거(사료)`, ...(evs.length ? evs.map((e: Any) => `- ${e.occurred_text_original ?? ''} ${e.summary_ko} [${(e.event_sources ?? []).map((x: Any) => x.article_id).join(', ')}] 「${(e.event_sources ?? [])[0]?.quote_text ?? ''}」`)
        : arts.map((a: Any) => `- ${a.article_id} ${a.articles?.title_ko ?? ''} (${a.role ?? ''}) ${a.articles?.source_url ?? ''}`)), '',
      `## 창작 가능 영역`, ...asList(s.creative_zones).map(x => `- ${x}`), '',
      `## 서술 금지(고증 제한) 영역`, ...asList(s.no_go_zones).map(x => `- ${x}`), '',
      `## 미확인 사항`, ...asList(s.unverified).map(x => `- ${x}`), '',
      `## 이용 조건`, typeof s.rights === 'string' ? s.rights : JSON.stringify(s.rights ?? '실록 원문: 공공누리 제1유형(출처표시)'), '',
      `출처: 전주 이야기 박물관(Jeonju Story Museum). AI가 정리한 후보 정보이며 역사적 사실로 확정된 것이 아닙니다.`,
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${s.source_id}_소재패키지.md`; a.click(); URL.revokeObjectURL(a.href)
  }

  return (
    <div className="wrap section">
      <p className="faint"><Link to="/vault">스토리 저장고</Link> / {s.source_id}{s.parent_source_id && <> · <Link to={`/vault/${s.parent_source_id}`}>{s.parent_source_id}</Link>에서 분리된 하위 소재</>}</p>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}><Status value={s.research_status} />{s.period && <span className="chip">{s.period}</span>}</div>
      <h1 style={{ marginTop: 14 }}>{s.title}</h1>
      <p style={{ fontSize: '1.1rem' }} className="muted">{s.one_line}</p>
      <div className="chips" style={{ margin: '12px 0 24px' }}>
        {(s.conflict_codes ?? []).map((c: string) => <span key={c} className="chip seal">{stripCode(c)}</span>)}
        {(s.genre_candidates ?? []).map((c: string) => <span key={c} className="chip">{stripCode(c)}</span>)}
        {(s.mood ?? []).map((c: string) => <span key={c} className="chip">{c}</span>)}
      </div>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 32 }}>
        {(s.works ?? []).filter((w: Any) => w.content_status?.startsWith('DRAFT')).map((w: Any) => <Link key={w.work_id} className="btn primary" to={`/theater/${w.work_id}`}>{w.title} 감상</Link>)}
        <button className="btn" onClick={exportPackage}>창작자 소재 패키지 내려받기</button>
      </div>

      <div style={{ display: 'grid', gap: 18, gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))' }}>
        {s.core_conflict && <div className="card"><h3>핵심 갈등</h3><p>{s.core_conflict}</p></div>}
        {asList(s.narrative_questions).length > 0 && <div className="card"><h3>서사적 질문</h3><ul>{asList(s.narrative_questions).map((x, i) => <li key={i}>{x}</li>)}</ul></div>}
        <div className="card"><h3><span className="lbl FS" style={{ marginRight: 8 }}>창작</span>창작 가능 영역</h3><ul>{asList(s.creative_zones).map((x, i) => <li key={i}>{x}</li>)}</ul></div>
        <div className="card"><h3><span className="lbl HF" style={{ marginRight: 8 }}>금지</span>서술 금지 영역</h3><ul>{asList(s.no_go_zones).map((x, i) => <li key={i}>{x}</li>)}</ul></div>
        {asList(s.unverified).length > 0 && <div className="card"><h3><span className="lbl UV" style={{ marginRight: 8 }}>미확인</span>기록에 없는 것</h3><ul>{asList(s.unverified).map((x, i) => <li key={i}>{x}</li>)}</ul></div>}
      </div>

      {s.historical_summary && <div className="section" style={{ paddingBottom: 0 }}><h2>기록 요지</h2><p className="muted">{s.historical_summary}</p></div>}

      {evs.length > 0 && (
        <div className="section" style={{ paddingBottom: 0 }}>
          <h2>사실 뼈대</h2><p className="faint">소재를 받치는 사건 후보와 원문 근거입니다. 원문 구절의 존재는 자동으로 확인했지만, 해석은 연구자 검토 전입니다.</p>
          <table className="list"><thead><tr><th>시점</th><th>사실</th><th>원문 근거</th><th>상태</th></tr></thead><tbody>
            {evs.map((e: Any) => (<tr key={e.event_id}><td style={{ whiteSpace: 'nowrap' }}>{e.occurred_text_original}</td><td>{e.summary_ko}</td>
              <td>{(e.event_sources ?? []).map((x: Any, i: number) => <div key={i}><span className="hanja">「{x.quote_text}」</span> <Link to={`/archive/${x.article_id}`} className="faint">{x.article_id}</Link> {x.quote_verified && <span className="chip">원문 일치</span>}</div>)}</td>
              <td><Status value={e.research_status} /></td></tr>))}
          </tbody></table>
        </div>
      )}

      <div className="section" style={{ paddingBottom: 0 }}>
        <h2>근거 기사 {arts.length}건</h2>
        <table className="list"><thead><tr><th>기사</th><th>날짜</th><th>역할</th></tr></thead><tbody>
          {arts.map((a: Any) => <tr key={a.article_id}><td><Link to={`/archive/${a.article_id}`}>{a.articles?.title_ko ?? a.article_id}</Link><div className="faint">{a.articles?.annals_name} · {a.article_id}</div></td><td style={{ whiteSpace: 'nowrap' }}>{a.articles?.date_original}</td><td>{a.role === 'fact_skeleton' ? '사실 뼈대' : a.role}</td></tr>)}
        </tbody></table>
      </div>

      {(children.length > 0 || (s.works ?? []).length > 0) && (
        <div className="section" style={{ paddingBottom: 0 }}>
          <h2>이 소재에서 파생된 것</h2>
          <div className="grid">
            {children.map(c => <Link key={c.source_id} to={`/vault/${c.source_id}`} className="card"><span className="chip seal">하위 소재 · {c.source_id}</span><h3 style={{ marginTop: 10 }}>{c.title}</h3><p className="muted">{c.one_line}</p></Link>)}
            {(s.works ?? []).map((w: Any) => <div key={w.work_id} className="card"><span className="chip ink">작품 · {w.work_id}</span><h3 style={{ marginTop: 10 }}>{w.title}</h3>
              <p className="faint">{w.content_status?.startsWith('DRAFT') ? '시나리오 초안(연구자 승인 전)' : w.content_status === 'ARCHIVED_REFERENCE' ? '보관된 이전 버전' : '기획 단계'}</p></div>)}
          </div>
        </div>
      )}
    </div>
  )
}
