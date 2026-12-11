import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export default function Home() {
  const [n, setN] = useState<{ a?: number; s?: number; src?: number }>({})
  useEffect(() => {
    Promise.all([
      supabase.from('articles').select('*', { count: 'exact', head: true }),
      supabase.from('screenings').select('*', { count: 'exact', head: true }),
      supabase.from('story_sources').select('*', { count: 'exact', head: true }),
    ]).then(([a, s, src]) => setN({ a: a.count ?? undefined, s: s.count ?? undefined, src: src.count ?? undefined }))
  }, [])
  const fmt = (v?: number) => (v == null ? '—' : v.toLocaleString('ko-KR'))
  return (
    <>
      <section className="hero">
        <div className="ink-blob b1" /><div className="ink-blob b2" /><div className="ink-blob b3" />
        <div className="wrap">
          <img className="seal-mark" src="/seal.svg" alt="" />
          <h1>기록된 역사에서<br />아직 쓰이지 않은 이야기로</h1>
          <p className="lead">조선왕조실록 속 전주의 기록을 생성형 AI로 찾아내고, 근거를 잃지 않은 채 창작의 원천스토리로 엮었습니다. 모든 이야기는 한 번의 클릭으로 원문까지 거슬러 올라갑니다.</p>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 28 }}>
            <Link className="btn primary" to="/theater/SVW-002">역사극장 입장</Link>
            <Link className="btn" to="/vault">스토리 저장고 둘러보기</Link>
          </div>
          <div className="stats">
            <div><b>{fmt(n.a)}</b><span>전주 관련 실록 기사(분석 대상)</span></div>
            <div><b>{fmt(n.s)}</b><span>AI 지역 관련성 선별</span></div>
            <div><b>{fmt(n.src)}</b><span>원천스토리 소재</span></div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="section-head"><h2>세 층으로 쌓은 이야기</h2></div>
          <div className="grid">
            <Link to="/archive" className="card">
              <span className="chip ink">1층 · 사료</span>
              <h3 style={{ marginTop: 12 }}>사료 기록관</h3>
              <p className="muted">실록 원문과 AI가 판정한 지역 관련성, 근거 구절을 그대로 보여 줍니다. 판정은 모두 검토 전 후보입니다.</p>
            </Link>
            <Link to="/vault" className="card">
              <span className="chip seal">2층 · 소재</span>
              <h3 style={{ marginTop: 12 }}>스토리 저장고</h3>
              <p className="muted">사료에서 길어 올린 갈등과 인물, 창작해도 되는 영역과 고증상 넘지 말아야 할 선을 소재 단위로 정리했습니다.</p>
            </Link>
            <Link to="/theater/SVW-002" className="card">
              <span className="chip">3층 · 작품</span>
              <h3 style={{ marginTop: 12 }}>역사극장</h3>
              <p className="muted">고지도 위에서 펼쳐지는 오디오 역사 팩션. 문장마다 사실인지 창작인지 확인할 수 있습니다.</p>
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
