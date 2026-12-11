import { useEffect, useRef } from 'react'
import OpenSeadragon from 'openseadragon'
import { IPlus, IMinus, IFocus } from './Icons'

export type Place = { place_id: string; name_ko: string | null; name_hanja: string | null; image_x: number | null; image_y: number | null }
export type Pt = { x: number; y: number; label: string; kind: string; note?: string }
export type Cue = { cam?: { x: number; y: number; z: number }; pin?: string; route?: 'road' | 'procession'; bubble?: { scene?: string; text?: string; at?: string } }
export type Cues = { points: Record<string, Pt>; route?: { label: string; note?: string; path: [number, number][] }; cues: Record<string, Cue> }
export type Marker = { id: string; x: number; y: number; label: string; count: number; active: boolean }
export type Insets = { left: number; right: number; top: number; bottom: number }

/** 고지도 타일: 스캔 테두리를 잘라 낸 판. 좌표는 원본(2445×3000) 기준으로 저장하고 여기서 보정한다. */
export const MAP_DZI = '/tiles/j172c.dzi'
const OX = 70, OY = 75

const KIND_LABEL: Record<string, string> = { real: '', recorded: '', fictional: '가상 위치', uncertain: '관계 미확인', inferred: '추론', estimated: '추정' }
const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!))

type Props = {
  places: Place[]; cues: Cues | null; cue: Cue | null
  markers?: Marker[]; onMarker?: (id: string) => void
  insets: Insets; cardRef?: React.RefObject<HTMLElement | null>
}

/** 이야기 흐름에 따라 카메라가 움직이고, 지도 좌표에 붙은 핀·경로·표식, 오른쪽 카드로 이어지는 연결선을 그리는 고지도 무대 */
export default function StoryMap({ places, cues, cue, markers = [], onMarker, insets, cardRef }: Props) {
  const host = useRef<HTMLDivElement>(null); const layer = useRef<HTMLDivElement>(null)
  const svg = useRef<SVGSVGElement>(null); const pinEl = useRef<HTMLDivElement>(null)
  const viewer = useRef<OpenSeadragon.Viewer | null>(null); const ready = useRef(false)
  const state = useRef<{ cue: Cue | null; cues: Cues | null; insets: Insets }>({ cue: null, cues: null, insets })
  const markerEls = useRef<HTMLElement[]>([]); const baseEls = useRef<Record<string, HTMLElement>>({})
  const onMarkerRef = useRef(onMarker); onMarkerRef.current = onMarker

  const vp = (x: number, y: number) => viewer.current!.viewport.imageToViewportCoordinates(x - OX, y - OY)
  const scr = (x: number, y: number) => viewer.current!.viewport.imageToViewerElementCoordinates(new OpenSeadragon.Point(x - OX, y - OY))

  // 화면 좌표 다시 계산(카메라가 움직일 때마다)
  const place = () => {
    const v = viewer.current; if (!v || !ready.current) return
    const { cue: c, cues: cs } = state.current
    const path = cs?.route?.path ?? []
    const seg = c?.route === 'road' ? path.slice(3, 6) : c?.route === 'procession' ? path : []
    const pts = seg.map(([x, y]) => { const p = scr(x, y); return `${p.x},${p.y}` }).join(' ')
    const s = svg.current!
    s.querySelectorAll('polyline').forEach((poly, i) => { poly.setAttribute('points', pts); poly.setAttribute('class', (i ? 'line ' : 'halo ') + (c?.route ?? '')) })
    const pt = c?.pin ? cs?.points[c.pin] : undefined
    const pe = pinEl.current!; const conn = s.querySelector('path.conn')!; const dot = s.querySelector('circle.conn-end')!
    if (pt) {
      const p = scr(pt.x, pt.y); pe.style.transform = `translate(${p.x}px, ${p.y}px)`; pe.style.opacity = '1'
      // 오른쪽 카드로 이어지는 곡선
      const card = cardRef?.current; const box = layer.current!.getBoundingClientRect()
      if (card && box.width >= 720) {
        const r = card.getBoundingClientRect(); const ex = r.left - box.left, ey = r.top - box.top + 34
        const dx = Math.max(60, (ex - p.x) * 0.5)
        conn.setAttribute('d', `M${p.x},${p.y} C${p.x + dx},${p.y} ${ex - dx},${ey} ${ex},${ey}`)
        dot.setAttribute('cx', `${ex}`); dot.setAttribute('cy', `${ey}`)
        s.classList.add('has-conn')
      } else s.classList.remove('has-conn')
    } else { pe.style.opacity = '0'; s.classList.remove('has-conn') }
  }

  const setMinZoom = () => {
    const v = viewer.current; const it = v?.world.getItemAt(0); if (!v || !it) return
    const cs = it.getContentSize(); const ct = v.viewport.getContainerSize()
    ;(v.viewport as unknown as { minZoomLevel: number }).minZoomLevel = Math.max(1, (ct.y / ct.x) / (cs.y / cs.x))  // 최대로 줄여도 지도가 화면을 덮는다
    v.viewport.applyConstraints(true)
  }

  // 대상 지점을 왼쪽 패널과 오른쪽 카드 사이 빈 곳의 가운데에 둔다
  const fly = (immediate = false) => {
    const v = viewer.current; const cam = state.current.cue?.cam; if (!v || !ready.current || !cam) return
    const hb = v.viewport.getHomeBounds(); const c = vp(cam.x, cam.y)
    const it = v.world.getItemAt(0); const cs = it.getContentSize(); const ih = cs.y / cs.x
    const ct = v.viewport.getContainerSize(); const ar = ct.y / ct.x
    const bw = Math.min(hb.width / cam.z, 1, ih / ar), bh = bw * ar
    const { left, right, top, bottom } = state.current.insets
    const fx = (left + (ct.x - left - right) / 2) / ct.x, fy = (top + (ct.y - top - bottom) / 2) / ct.y
    v.viewport.fitBounds(new OpenSeadragon.Rect(c.x - bw * fx, c.y - bh * fy, bw, bh), immediate)
  }

  useEffect(() => {
    const v = OpenSeadragon({ element: host.current!, tileSources: MAP_DZI, showNavigationControl: false, animationTime: 2.0,
      springStiffness: 5.5, visibilityRatio: 1, constrainDuringPan: true, maxZoomPixelRatio: 2.4, gestureSettingsMouse: { clickToZoom: false } })
    viewer.current = v
    v.addHandler('open', () => {
      ready.current = true; setMinZoom()
      for (const p of places) {  // 지도에 표기된 장소 이름(작게)
        if (p.image_x == null || p.image_y == null) continue
        const el = document.createElement('div'); el.className = 'map-pin'; baseEls.current[p.place_id] = el
        el.innerHTML = `<span class="dot"></span><span class="name">${esc(`${p.name_hanja ?? ''} ${p.name_ko ?? ''}`)}</span>`
        v.addOverlay({ element: el, location: vp(p.image_x, p.image_y), placement: OpenSeadragon.Placement.CENTER })
      }
      drawMarkers(); fly(true); place()
    })
    v.addHandler('animation', place); v.addHandler('update-viewport', place); v.addHandler('resize', () => { setMinZoom(); fly(true); place() })
    return () => { v.destroy(); viewer.current = null; ready.current = false }
  }, []) // eslint-disable-line

  // 이야기 표식(첫 화면)
  const drawMarkers = () => {
    const v = viewer.current; if (!v || !ready.current) return
    markerEls.current.forEach(el => v.removeOverlay(el)); markerEls.current = []
    const ids = new Set(markers.map(m => m.id))  // 이야기 표식이 있는 장소는 기본 이름표를 숨긴다(겹침 방지)
    Object.entries(baseEls.current).forEach(([id, el]) => el.classList.toggle('hidden', ids.has(id)))
    for (const m of markers) {
      const el = document.createElement('button'); el.type = 'button'
      el.className = 'story-marker' + (m.active ? ' active' : ''); el.setAttribute('aria-label', `${m.label} 이야기 ${m.count}편`)
      el.innerHTML = `<span class="mk">${m.count}</span><span class="mk-l">${esc(m.label)}</span>`
      new OpenSeadragon.MouseTracker({ element: el, clickHandler: () => onMarkerRef.current?.(m.id) })
      v.addOverlay({ element: el, location: vp(m.x, m.y), placement: OpenSeadragon.Placement.CENTER })
      markerEls.current.push(el)
    }
  }
  useEffect(drawMarkers, [markers]) // eslint-disable-line

  useEffect(() => {
    const prev = state.current; state.current = { cue, cues, insets }
    const pt = cue?.pin ? cues?.points[cue.pin] : undefined
    if (pinEl.current) {
      pinEl.current.className = `story-pin ${pt?.kind ?? ''}`
      pinEl.current.innerHTML = pt ? `<span class="ring"></span><span class="lbl">${esc(pt.label)}${KIND_LABEL[pt.kind] ? ` <em>${KIND_LABEL[pt.kind]}</em>` : ''}</span>` : ''
      pinEl.current.title = pt?.note ?? ''
    }
    if (prev.cue?.cam !== cue?.cam || prev.insets.left !== insets.left || prev.insets.right !== insets.right || prev.insets.bottom !== insets.bottom) fly()
    requestAnimationFrame(place)
  }, [cue, cues, insets]) // eslint-disable-line

  // 지도 조작 버튼
  const zoomBy = (f: number) => { const v = viewer.current; if (v) { v.viewport.zoomBy(f); v.viewport.applyConstraints() } }
  const home = () => { const v = viewer.current; if (!v) return; state.current.cue ? fly() : v.viewport.goHome() }

  return (
    <div className="map-host" role="img" aria-label="전주부지도(전주 172) 고지도 위에 이야기의 장소를 표시">
      <div ref={host} style={{ width: '100%', height: '100%' }} />
      <div ref={layer} className="story-layer" aria-hidden="true">
        <svg ref={svg} className="story-route"><polyline /><polyline /><path className="conn" /><circle className="conn-end" r="4" /></svg>
        <div ref={pinEl} className="story-pin" />
      </div>
      <div className="map-ctrl">
        <button onClick={() => zoomBy(1.4)} aria-label="확대" title="확대"><IPlus /></button>
        <button onClick={() => zoomBy(1 / 1.4)} aria-label="축소" title="축소"><IMinus /></button>
        <button onClick={home} aria-label="현재 장소로 돌아가기" title="현재 장소로 돌아가기"><IFocus /></button>
      </div>
    </div>
  )
}
