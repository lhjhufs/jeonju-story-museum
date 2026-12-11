import { Link } from 'react-router-dom'
import { FormEvent, useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { Status, Loading } from '../components/Bits'
import { STATUS, RELEVANCE } from '../lib/labels'
type Any = Record<string, any>
const STATES = Object.keys(STATUS)

export default function Review() {
  const [session, setSession] = useState<Session | null>(null); const [isAdmin, setIsAdmin] = useState<boolean | null>(null)
  const [email, setEmail] = useState(''); const [pw, setPw] = useState(''); const [msg, setMsg] = useState('')
  const [tab, setTab] = useState<'screening' | 'event' | 'story_source'>('screening')
  const [rows, setRows] = useState<Any[] | null>(null); const [log, setLog] = useState<Any[]>([]); const [note, setNote] = useState<Record<string, string>>({})

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s)); return () => sub.subscription.unsubscribe()
  }, [])
  useEffect(() => {
    if (!session) { setIsAdmin(null); return }
    supabase.from('admins').select('user_id').eq('user_id', session.user.id).maybeSingle().then(({ data }) => setIsAdmin(!!data))
  }, [session])
  const load = () => {
    setRows(null)
    const q = tab === 'screening' ? supabase.from('screenings').select('screening_id,relevance_code,relevance_reason,research_status,articles(article_id,title_ko,date_original)').order('screening_id')
      : tab === 'event' ? supabase.from('events').select('event_id,title_ko,occurred_text_original,research_status,origin').order('event_id')
      : supabase.from('story_sources').select('source_id,title,research_status').order('source_id')
    q.then(({ data }) => setRows(data ?? []))
    supabase.from('review_log').select('*').order('created_at', { ascending: false }).limit(20).then(({ data }) => setLog(data ?? []))
  }
  useEffect(() => { if (isAdmin) load() }, [isAdmin, tab]) // eslint-disable-line

  const login = async (e: FormEvent) => {
    e.preventDefault(); setMsg('')
    if (!email || !pw) { setMsg('이메일과 비밀번호를 입력해 주세요.'); return }
    const { error } = await supabase.auth.signInWithPassword({ email, password: pw }); if (error) setMsg('로그인하지 못했습니다. 이메일과 비밀번호를 확인해 주세요.')
  }
  const change = async (id: string, to: string) => {
    const { error } = await supabase.rpc('set_research_status', { p_entity: tab, p_id: id, p_to: to, p_note: note[id] || null })
    if (error) setMsg('상태를 바꾸지 못했습니다: ' + error.message); else { setMsg('상태를 바꾸고 이력을 남겼습니다.'); load() }
  }
  const idOf = (r: Any) => String(tab === 'screening' ? r.screening_id : tab === 'event' ? r.event_id : r.source_id)

  return (
    <div className="wrap section">
      <h1>연구자 검토</h1>
      <p className="muted">AI 후보의 검증 상태를 바꾸고 이력을 남기는 관리 화면입니다. 관리자로 등록된 연구자만 쓸 수 있으며, 공개 페이지에는 바뀐 상태가 바로 반영됩니다.</p>
      {!session ? (
        <form onSubmit={login} className="card" style={{ maxWidth: 420 }}>
          <label>이메일<br /><input className="search" type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="username" /></label><br /><br />
          <label>비밀번호<br /><input className="search" type="password" value={pw} onChange={e => setPw(e.target.value)} autoComplete="current-password" /></label><br /><br />
          <button className="btn primary" type="submit">로그인</button>
          {msg && <p className="faint" role="alert" style={{ marginTop: 10 }}>{msg}</p>}
        </form>
      ) : isAdmin === null ? <Loading /> : !isAdmin ? (
        <div className="card"><p>이 계정은 관리자로 등록되어 있지 않습니다.</p><button className="btn" onClick={() => supabase.auth.signOut()}>로그아웃</button></div>
      ) : (
        <>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 16 }}>
            <div className="filters" role="tablist" style={{ margin: 0 }}>
              <button aria-pressed={tab === 'screening'} onClick={() => setTab('screening')}>AI 선별 151</button>
              <button aria-pressed={tab === 'event'} onClick={() => setTab('event')}>사건 후보</button>
              <button aria-pressed={tab === 'story_source'} onClick={() => setTab('story_source')}>원천스토리 소재</button>
            </div>
            <span style={{ flex: 1 }} /><span className="faint">{session.user.email}</span>
            <button className="btn ghost" onClick={() => supabase.auth.signOut()}>로그아웃</button>
          </div>
          {msg && <p className="faint" role="status">{msg}</p>}
          {!rows ? <Loading /> : (
            <table className="list"><thead><tr><th>대상</th><th>현재 상태</th><th>메모</th><th>상태 변경</th></tr></thead><tbody>
              {rows.map(r => { const id = idOf(r); return (
                <tr key={id}>
                  <td>{tab === 'screening' ? <><Link to={`/archive/${r.articles?.article_id}`}>{r.articles?.title_ko}</Link><div className="faint">{r.relevance_code} {RELEVANCE[r.relevance_code]} · {r.articles?.date_original}</div></>
                    : tab === 'event' ? <>{r.title_ko}<div className="faint">{r.event_id} · {r.occurred_text_original}</div></>
                    : <Link to={`/vault/${r.source_id}`}>{r.title}</Link>}</td>
                  <td><Status value={r.research_status} /></td>
                  <td><input className="search" style={{ maxWidth: 200 }} placeholder="판단 근거" value={note[id] ?? ''} onChange={e => setNote({ ...note, [id]: e.target.value })} aria-label="메모" /></td>
                  <td><select value={r.research_status} onChange={e => change(id, e.target.value)} aria-label="상태 변경">{STATES.map(s => <option key={s} value={s}>{STATUS[s]}</option>)}</select></td>
                </tr>) })}
            </tbody></table>)}
          <h2 style={{ marginTop: 32 }}>최근 검토 이력</h2>
          {log.length === 0 ? <p className="faint">아직 검토 이력이 없습니다.</p> : (
            <table className="list"><thead><tr><th>시각</th><th>대상</th><th>변경</th><th>메모</th></tr></thead><tbody>
              {log.map(l => <tr key={l.id}><td>{new Date(l.created_at).toLocaleString('ko-KR')}</td><td>{l.entity_type} {l.entity_id}</td><td>{STATUS[l.from_status] ?? '-'} → {STATUS[l.to_status]}</td><td>{l.note}</td></tr>)}
            </tbody></table>)}
        </>
      )}
    </div>
  )
}
