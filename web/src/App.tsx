import { NavLink, Route, Routes, Link, useLocation, Navigate, useParams } from 'react-router-dom'
import { useEffect } from 'react'
import Atlas from './pages/Atlas'
import Vault from './pages/Vault'
import SourceDetail from './pages/SourceDetail'
import Archive from './pages/Archive'
import ArticlePage from './pages/ArticlePage'
import Review from './pages/Review'
import About from './pages/About'

export default function App() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  const theater = pathname === '/' || pathname.startsWith('/play') || pathname.startsWith('/theater')
  return (
    <>
      {!theater && (
        <header className="site-head">
          <div className="wrap">
            <Link to="/" className="brand" aria-label="전주 이야기 박물관 홈">
              <img src="/seal.svg" alt="" />
              <span><b>전주 이야기 박물관</b><small>JEONJU STORY MUSEUM</small></span>
            </Link>
            <nav className="nav" aria-label="주 메뉴">
              <NavLink to="/" end>이야기 지도</NavLink>
              <NavLink to="/vault">스토리 저장고</NavLink>
              <NavLink to="/archive">사료 기록관</NavLink>
              <NavLink to="/about">소개</NavLink>
            </nav>
          </div>
        </header>
      )}
      <main>
        <Routes>
          <Route path="/" element={<Atlas />} />
          <Route path="/play/:id" element={<Atlas />} />
          <Route path="/vault" element={<Vault />} />
          <Route path="/vault/:id" element={<SourceDetail />} />
          <Route path="/archive" element={<Archive />} />
          <Route path="/archive/:id" element={<ArticlePage />} />
          <Route path="/theater/:id" element={<OldTheater />} />
          <Route path="/review" element={<Review />} />
          <Route path="/about" element={<About />} />
          <Route path="*" element={<div className="wrap section"><h2>페이지를 찾을 수 없습니다</h2><Link className="btn" to="/">홈으로</Link></div>} />
        </Routes>
      </main>
      {!theater && (
        <footer className="site-foot">
          <div className="wrap">
            <p>사료: 국사편찬위원회 조선왕조실록 원문(태조~철종, 공공데이터포털, 공공누리 제1유형). 고지도: 국립전주박물관 소장 〈전주부지도〉(전주 172), e뮤지엄, 공공누리 제1유형. 음성: ElevenLabs로 생성.</p>
            <p>AI가 분석·추출한 내용은 모두 연구자 검토 전 후보이며, 역사적 사실로 확정된 것이 아닙니다. 역사극장의 인물과 장면은 창작입니다. · <Link to="/about">소개와 이용 조건</Link> · <Link to="/review">연구자 검토</Link></p>
          </div>
        </footer>
      )}
    </>
  )
}

/** 예전 역사극장 주소(/theater/:id)는 지도 위 극장(/play/:id)으로 보낸다 */
function OldTheater() { const { id } = useParams(); const { search } = useLocation(); return <Navigate to={`/play/${id}${search}`} replace /> }
