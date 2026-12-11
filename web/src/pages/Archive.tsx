import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Loading, ErrorNote, Status } from '../components/Bits'
import { RELEVANCE } from '../lib/labels'

type Row = { screening_id: number; relevance_code: string; relevance_reason: string; research_status: string; mismatch_type: string | null;
  articles: { article_id: string; title_ko: string; date_original: string; annals_name: string } }

export default function Archive() {
  const [rows, setRows] = useState<Row[] | null>(null); const [err, setErr] = useState<unknown>(null)
  const [code, setCode] = useState('전체'); const [q, setQ] = useState('')
  useEffect(() => {
    supabase.from('screenings').select('screening_id,relevance_code,relevance_reason,research_status,mismatch_type,articles(article_id,title_ko,date_original,annals_name)')
      .order('relevance_code').then(({ data, error }) => { if (error) setErr(error); else setRows(data as unknown as Row[]) })
  }, [])
  const counts: Record<string, number> = {}; (rows ?? []).forEach(r => { counts[r.relevance_code] = (counts[r.relevance_code] ?? 0) + 1 })
  const shown = (rows ?? []).filter(r => (code === '전체' || r.relevance_code === code) && (!q || (r.articles.title_ko + r.relevance_reason).includes(q)))
  return (
    <div className="wrap section">
      <h1>사료 기록관</h1>
      <p className="muted">조선왕조실록(태조~철종)에서 전주 관련 검색어로 찾은 기사 1,933건 가운데, 생성형 AI가 지역 관련성을 판정한 151건입니다. 판정은 모두 연구자 검토 전 후보입니다.</p>
      <input className="search" placeholder="기사 제목이나 판정 근거로 찾기" value={q} onChange={e => setQ(e.target.value)} aria-label="기사 검색" />
      <div className="filters" role="group" aria-label="지역 관련성" style={{ marginTop: 14 }}>
        {['전체', 'R1', 'R2', 'R3', 'R4', 'R5'].map(c => <button key={c} aria-pressed={code === c} onClick={() => setCode(c)}>{c === '전체' ? `전체 ${rows?.length ?? ''}` : `${c} ${RELEVANCE[c]} ${counts[c] ?? 0}`}</button>)}
      </div>
      {err ? <ErrorNote error={err} /> : !rows ? <Loading /> : (
        <table className="list">
          <thead><tr><th style={{ width: '38%' }}>기사</th><th>관련성</th><th>AI 판정 근거</th><th>상태</th></tr></thead>
          <tbody>{shown.map(r => (
            <tr key={r.screening_id}>
              <td><Link to={`/archive/${r.articles.article_id}`}>{r.articles.title_ko}</Link><div className="faint">{r.articles.annals_name} · {r.articles.date_original}</div></td>
              <td style={{ whiteSpace: 'nowrap' }}><span className={`chip ${r.relevance_code === 'R1' ? 'ink' : r.relevance_code === 'R4' ? '' : 'seal'}`}>{r.relevance_code} {RELEVANCE[r.relevance_code]}</span>{r.mismatch_type && r.mismatch_type !== 'NONE' && <div className="faint">오매칭: {r.mismatch_type}</div>}</td>
              <td className="muted" style={{ fontSize: '.88rem' }}>{r.relevance_reason?.slice(0, 120)}{(r.relevance_reason?.length ?? 0) > 120 ? '…' : ''}</td>
              <td><Status value={r.research_status} /></td>
            </tr>))}
          </tbody>
        </table>
      )}
    </div>
  )
}
