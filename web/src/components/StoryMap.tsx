import { useEffect, useRef } from 'react'
import OpenSeadragon from 'openseadragon'
import type { Place } from './MapViewer'

export type Pt = { x: number; y: number; label: string; kind: 'real' | 'fictional' | 'uncertain' | 'estimated'; note?: string }
export type Cue = { cam?: { x: number; y: number; z: number }; pin?: string; route?: 'road' | 'procession'; bubble?: { scene?: string; text?: string; at?: string } }
export type Cues = { points: Record<string, Pt>; route?: { label: string; note?: string; path: [number, number][] }; cues: Record<string, Cue> }
type Props = { dzi: string; places: Place[]; cues: Cues | null; cue: Cue | null; images: Record<string, { src: string; title: string; credit?: string }> }

const KIND_LABEL: Record<string, string> = { real: '', fictional: '가상 위치', uncertain: '관계 미확인', estimated: '추정' }
const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!))

/** 이야기 흐름에 따라 카메라가 움직이고, 지도 좌표에 붙은 핀·경로·말풍선을 그리는 고지도 무대 */
export default function StoryMap({ dzi, places, cues, cue, images }: Props) {
  const host = useRef<HTMLDivElement>(null); const layer = useRef<HTMLDivElement>(null)
  const svg = useRef<SVGSVGElement>(null); const pinEl = useRef<HTMLDivElement>(null); const bubbleEl = useRef<HTMLDivElement>(null)
  const viewer = useRef<OpenSeadragon.Viewer | null>(null); const ready = useRef(false)
  const state = useRef<{ cue: Cue | null; cues: Cues | null }>({ cue: null, cues: null })

  // 화면 좌표 다시 계산(카메라가 움직일 때마다)
  const place = () => {
    const v = viewer.current; if (!v || !ready.current) return
    const { cue: c, cues: cs } = state.current
    const toScr = (x: number, y: number) => v.viewport.imageToViewerElementCoordinates(new OpenSeadragon.Point(x, y))
    // 경로
    const s = svg.current!
    const path = cs?.route?.path ?? []
    const seg = c?.route === 'road' ? path.slice(3, 6) : c?.route === 'procession' ? path : []
    const pts = seg.map(([x, y]) => { const p = toScr(x, y); return `${p.x},${p.y}` }).join(' ')
    s.querySelectorAll('polyline').forEach((poly, i) => { poly.setAttribute('points', pts); poly.setAttribute('class', (i ? 'line ' : 'halo ') + (c?.route ?? '')) })
    // 핀
    const pt = c?.pin ? cs?.points[c.pin] : undefined
    const pe = pinEl.current!
    if (pt) { const p = toScr(pt.x, pt.y); pe.style.transform = `translate(${p.x}px, ${p.y}px)`; pe.style.opacity = '1' } else pe.style.opacity = '0'
    // 말풍선
    const be = bubbleEl.current!; const at = c?.bubble?.at ? cs?.points[c.bubble.at] : pt
    if (c?.bubble && at) {
      const p = toScr(at.x, at.y); const box = layer.current!.getBoundingClientRect()
      const w = be.offsetWidth || 260, h = be.offsetHeight || 200
      const mobile = box.width < 720
      let left = p.x - w / 2, top = p.y - h - 26
      if (!mobile) { left = Math.max(12, Math.min(box.width - w - 12, left)); top = Math.max(12, top) }
      be.style.transform = mobile ? 'none' : `translate(${left}px, ${top}px)`
      be.style.setProperty('--tail', `${Math.max(16, Math.min(w - 16, p.x - left))}px`)
      be.classList.toggle('mobile', mobile); be.style.opacity = '1'
    } else be.style.opacity = '0'
  }

  useEffect(() => {
    const v = OpenSeadragon({ element: host.current!, tileSources: dzi, showNavigationControl: false, animationTime: 2.2,
      springStiffness: 5.5, visibilityRatio: 1, constrainDuringPan: true, maxZoomPixelRatio: 2.4, gestureSettingsMouse: { clickToZoom: false } })
    viewer.current = v
    // 최대로 줄여도 지도가 화면을 꽉 채우게: 최소 확대 = 화면을 덮는 확대(여백 없음)
    const setMinZoom = () => {
      const it = v.world.getItemAt(0); if (!it) return
      const cs = it.getContentSize(); const ct = v.viewport.getContainerSize()
      ;(v.viewport as unknown as { minZoomLevel: number }).minZoomLevel = Math.max(1, (ct.y / ct.x) / (cs.y / cs.x)) * 1.04  // 스캔 가장자리 여백도 살짝 가린다
      v.viewport.applyConstraints(true)
    }
    v.addHandler('open', () => {
      ready.current = true; setMinZoom()
      for (const p of places) {  // 지도에 표기된 실제 장소(작게)
        if (p.image_x == null || p.image_y == null) continue
        const el = document.createElement('div'); el.className = 'map-pin'
        el.innerHTML = `<span class="dot"></span><span class="name">${esc(`${p.name_hanja ?? ''} ${p.name_ko ?? ''}`)}</span>`
        v.addOverlay({ element: el, location: v.viewport.imageToViewportCoordinates(p.image_x, p.image_y), placement: OpenSeadragon.Placement.CENTER })
      }
      fly(true); place()
    })
    v.addHandler('animation', place); v.addHandler('update-viewport', place); v.addHandler('resize', () => { setMinZoom(); fly(true); place() })
    return () => { v.destroy(); viewer.current = null; ready.current = false }
  }, [dzi]) // eslint-disable-line

  const fly = (immediate = false) => {
    const v = viewer.current; const cam = state.current.cue?.cam; if (!v || !ready.current || !cam) return
    const hb = v.viewport.getHomeBounds(); const c = v.viewport.imageToViewportCoordinates(cam.x, cam.y)
    const it = v.world.getItemAt(0); const cs = it.getContentSize(); const ih = cs.y / cs.x  // 이미지 세로(뷰포트 단위, 가로=1)
    const ar = hb.height / hb.width  // 화면 세로/가로
    const bw = Math.min(hb.width / cam.z, 1, ih / ar), bh = bw * ar  // 어떤 확대에서도 지도가 화면을 꽉 채우게(여백 없음)
    v.viewport.fitBounds(new OpenSeadragon.Rect(c.x - bw / 2, c.y - bh * 0.4, bw, bh), immediate)  // 자막 카드에 가리지 않게 위쪽에 둔다
  }

  useEffect(() => {
    const prev = state.current.cue; state.current = { cue, cues }
    // 핀·말풍선 내용
    const pt = cue?.pin ? cues?.points[cue.pin] : undefined
    if (pinEl.current) {
      pinEl.current.className = `story-pin ${pt?.kind ?? ''}`
      pinEl.current.innerHTML = pt ? `<span class="ring"></span><span class="lbl">${esc(pt.label)}${KIND_LABEL[pt.kind] ? ` <em>${KIND_LABEL[pt.kind]}</em>` : ''}</span>` : ''
      pinEl.current.title = pt?.note ?? ''
    }
    if (bubbleEl.current) {
      const b = cue?.bubble; const img = b?.scene ? images[b.scene] : undefined
      bubbleEl.current.innerHTML = !b ? '' : img
        ? `<img src="${img.src}" alt="${esc(img.title)} 장면 삽화(창작)"/><div class="cap"><b>${esc(img.title)}</b><span>AI 생성 삽화 · 창작</span></div>`
        : `<div class="txt">${esc(b.text ?? '')}</div>`
      bubbleEl.current.classList.toggle('has-img', !!img)
      if (prev?.bubble !== cue?.bubble) { bubbleEl.current.classList.remove('pop'); void bubbleEl.current.offsetWidth; bubbleEl.current.classList.add('pop') }
    }
    if (prev?.cam !== cue?.cam) fly()
    requestAnimationFrame(place)
  }, [cue, cues, images]) // eslint-disable-line

  return (
    <div className="map-host" role="img" aria-label="전주부지도(전주 172) 고지도 위에 이야기의 장소를 표시">
      <div ref={host} style={{ width: '100%', height: '100%' }} />
      <div ref={layer} className="story-layer" aria-hidden="true">
        <svg ref={svg} className="story-route"><polyline /><polyline /></svg>
        <div ref={pinEl} className="story-pin" />
        <div ref={bubbleEl} className="story-bubble" />
      </div>
    </div>
  )
}
