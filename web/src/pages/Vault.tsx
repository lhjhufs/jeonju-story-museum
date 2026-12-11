import { Link } from 'react-router-dom'
import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Loading, ErrorNote, Status } from '../components/Bits'
import { stripCode } from '../lib/labels'

type Src = { source_id: string; parent_source_id: string | null; title: string; one_line: string | null; period: string | null;
  conflict_codes: string[] | null; genre_candidates: string[] | null; research_status: string; works: { work_id: string; title: string; content_status: string }[];
  source_articles: { article_id: string }[] }

export default function Vault() {
  const [rows, setRows] = useState<Src[] | null>(null); const [err, setErr] = useState<unknown>(null)
  const [conflict, setConflict] = useState<string>('전체'); const [q, setQ] = useState('')
  useEffect(() => {
    supabase.from('story_sources').select('source_id,parent_source_id,title,one_line,period,conflict_codes,genre_candidates,research_status,works!works_source_id_fkey(work_id,title,content_status),source_articles(article_id)')
      .order('source_id').then(({ data, error }) => { if (error) setErr(error); else setRows(data as unknown as Src[]) })
  }, [])
  const conflicts = useMemo(() => ['전체', ...Array.from(new Set((rows ?? []).flatMap(r => (r.conflict_codes ?? []).map(stripCode))))], [rows])
  const shown = (rows ?? []).filter(r => (conflict === '전체' || (r.conflict_codes ?? []).map(stripCode).includes(conflict))
    && (!q || (r.title + (r.one_line ?? '')).includes(q)))
  return (
    <div className="wrap section">
      <div className="section-head">
        <div><h1>스토리 저장고</h1><p className="muted">사료에서 발굴한 원천스토리 소재입니다. 갈등으로 찾아보세요. 사건명이나 인물명을 몰라도 괜찮습니다.</p></div>
      </div>
      <input className="search" placeholder="제목이나 한 줄 요약으로 찾기" value={q} onChange={e => setQ(e.target.value)} aria-label="소재 검색" />
      <div className="filters" role="group" aria-label="갈등 유형" style={{ marginTop: 14 }}>
        {conflicts.map(c => <button key={c} aria-pressed={conflict === c} onClick={() => setConflict(c)}>{c}</button>)}
      </div>
      {err ? <ErrorNote error={err} /> : !rows ? <Loading /> : (
        <div className="grid">
          {shown.map(s => (
            <Link key={s.source_id} to={`/vault/${s.source_id}`} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
                <span className="faint">{s.source_id}{s.parent_source_id ? ` · ${s.parent_source_id}에서 분리` : ''}</span>
                <Status value={s.research_status} />
              </div>
              <h3 style={{ marginTop: 10 }}>{s.title}</h3>
              <p className="muted" style={{ fontSize: '.93rem' }}>{s.one_line}</p>
              <div className="chips">
                {(s.conflict_codes ?? []).slice(0, 3).map(c => <span key={c} className="chip seal">{stripCode(c)}</span>)}
                <span className="chip">근거 기사 {s.source_articles.length}건</span>
                {s.works.length > 0 && <span className="chip ink">작품 {s.works.length}</span>}
              </div>
            </Link>
          ))}
          {shown.length === 0 && <p className="faint">조건에 맞는 소재가 없습니다.</p>}
        </div>
      )}
    </div>
  )
}
