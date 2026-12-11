/** 같은 굵기·크기의 선 아이콘(24×24). 재생 삼각형은 눈으로 보기에 가운데가 되도록 오른쪽으로 살짝 옮겼다. */
type P = { size?: number }
const S = ({ size = 20, children }: P & { children: React.ReactNode }) =>
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
export const IPrev = (p: P) => <S {...p}><path d="M14.5 6l-6 6 6 6" /></S>
export const INext = (p: P) => <S {...p}><path d="M9.5 6l6 6-6 6" /></S>
export const IPlay = (p: P) => <S {...p}><path d="M9 6.2v11.6c0 .6.7 1 1.2.7l8.6-5.8a.85.85 0 0 0 0-1.4L10.2 5.5c-.5-.3-1.2.1-1.2.7z" fill="currentColor" stroke="none" /></S>
export const IPause = (p: P) => <S {...p}><path d="M8.5 6v12M15.5 6v12" strokeWidth={2.6} /></S>
export const ISound = (p: P) => <S {...p}><path d="M4 9.5v5h3.5L12 18V6L7.5 9.5H4z" fill="currentColor" strokeWidth={1.4} /><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" /></S>
export const IMute = (p: P) => <S {...p}><path d="M4 9.5v5h3.5L12 18V6L7.5 9.5H4z" fill="currentColor" strokeWidth={1.4} /><path d="M16 9.5l5 5M21 9.5l-5 5" /></S>
export const IClose = (p: P) => <S {...p}><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" /></S>
export const IPlus = (p: P) => <S {...p}><path d="M12 6v12M6 12h12" /></S>
export const IMinus = (p: P) => <S {...p}><path d="M6 12h12" /></S>
export const IFocus = (p: P) => <S {...p}><circle cx="12" cy="12" r="6.5" /><circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none" /><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" /></S>
export const IShare = (p: P) => <S {...p}><circle cx="17" cy="6" r="2.2" /><circle cx="7" cy="12" r="2.2" /><circle cx="17" cy="18" r="2.2" /><path d="M9 11l6-3.8M9 13l6 3.8" /></S>
export const IChevL = (p: P) => <S {...p}><path d="M14 7l-5 5 5 5" /></S>
export const IChevR = (p: P) => <S {...p}><path d="M10 7l5 5-5 5" /></S>
