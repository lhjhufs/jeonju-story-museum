import { LABELS, STATUS } from '../lib/labels'
export function Label({ code }: { code: string }) {
  const l = LABELS[code]; if (!l) return null
  return <span className={`lbl ${code}`} title={`${l.name} — ${l.desc}`}>{l.short}</span>
}
export function Status({ value }: { value?: string | null }) {
  const v = value || 'ai_candidate'
  return <span className={`status ${v}`}>{STATUS[v] ?? v}</span>
}
export function Loading() { return <p className="faint" role="status">불러오는 중…</p> }
export function ErrorNote({ error }: { error: unknown }) {
  return <p className="faint" role="alert">데이터를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요. ({String((error as Error)?.message ?? error)})</p>
}
export function Highlight({ text, quotes }: { text: string; quotes: string[] }) {
  const qs = quotes.filter(Boolean).map(q => q.replace(/\s+/g, ''))
  if (!qs.length) return <>{text}</>
  // 공백을 무시하고 구절 위치를 찾아 강조한다
  const flat: number[] = []; let compact = ''
  for (let i = 0; i < text.length; i++) if (!/\s/.test(text[i])) { flat.push(i); compact += text[i] }
  const ranges: [number, number][] = []
  for (const q of qs) { const k = compact.indexOf(q); if (k >= 0) ranges.push([flat[k], flat[k + q.length - 1] + 1]) }
  ranges.sort((a, b) => a[0] - b[0])
  const out: JSX.Element[] = []; let pos = 0
  ranges.forEach(([a, b], i) => { if (a < pos) return; out.push(<span key={'t' + i}>{text.slice(pos, a)}</span>); out.push(<mark key={'m' + i}>{text.slice(a, b)}</mark>); pos = b })
  out.push(<span key="end">{text.slice(pos)}</span>)
  return <>{out}</>
}
