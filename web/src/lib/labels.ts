export const LABELS: Record<string, { short: string; name: string; desc: string }> = {
  HF: { short: '사실', name: '기록된 역사적 사실', desc: '사료 원문으로 확인되는 내용입니다. 근거 기사와 원문 구절이 연결되어 있습니다.' },
  HI: { short: '해석', name: '역사적 해석', desc: '연구 문헌에 근거한 해석입니다.' },
  CR: { short: '재현', name: '맥락 재현', desc: '복식·건축·생활 등 시대 맥락을 고증 자료에 근거해 재현한 내용입니다.' },
  FC: { short: '창작 인물', name: '창작 인물', desc: '이야기를 위해 지어낸 인물입니다.' },
  FD: { short: '창작 대사', name: '창작 대사', desc: '지어낸 대사입니다. 기록과 어긋나지 않게 쓴 소문·전갈이라도 대사 자체는 기록이 아닙니다.' },
  FS: { short: '창작 장면', name: '창작 장면·서술', desc: '지어낸 장면과 서술입니다.' },
  UV: { short: '미확인', name: '미확인 정보', desc: '기록으로 확인되지 않았거나 관계가 불분명한 정보입니다.' },
  NOTICE: { short: '안내', name: '작품 밖 안내', desc: '이야기 바깥의 고지 문구입니다.' },
}
export const STATUS: Record<string, string> = {
  ai_candidate: 'AI 후보 · 연구자 검토 전', in_review: '검토 중', confirmed: '연구자 확정', disputed: '쟁점', rejected: '반려',
}
export const RELEVANCE: Record<string, string> = { R1: '직접 관련', R2: '맥락 관련', R3: '간접 관련', R4: '무관', R5: '판단 보류' }
export const stripCode = (s: string) => s.replace(/^[A-Z]{2,4}-\d+\s*/, '')

/** 실록 기사 ID → 『실록명』 왕력 연월일 (예: woa_10904014_001 → 『광해군일기』 9년 4월 14일) */
const BOOKS: Record<string, string> = { wda: '세종실록', wia: '성종실록', wna: '선조실록', wnb: '선조수정실록', woa: '광해군일기(중초본)', wob: '광해군일기(정초본)', wra: '현종실록', wrb: '현종개수실록', wua: '영조실록' }
export const citeArticle = (id: string) => {
  const m = id.match(/^(w[a-z]{2})_1(\d\d)(\d\d)(\d)(\d\d)/); if (!m) return id
  const [, b, y, mo, leap, d] = m
  return `『${BOOKS[b] ?? b}』 ${+y}년 ${leap === '1' ? '윤' : ''}${+mo}월 ${+d}일`
}
