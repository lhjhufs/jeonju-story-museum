import { useEffect, useRef } from 'react'
import OpenSeadragon from 'openseadragon'

export type Place = { place_id: string; name_ko: string | null; name_hanja: string | null; image_x: number | null; image_y: number | null }
type Props = { dzi: string; places: Place[]; focusPlaceId: string | null; highlightIds: string[]; mode: string }

export default function MapViewer({ dzi, places, focusPlaceId, highlightIds, mode }: Props) {
  const host = useRef<HTMLDivElement>(null); const viewer = useRef<OpenSeadragon.Viewer | null>(null)
  const ready = useRef(false); const pending = useRef<() => void>()
  useEffect(() => {
    const v = OpenSeadragon({ element: host.current!, tileSources: dzi, showNavigationControl: false, animationTime: 1.6,
      springStiffness: 6, visibilityRatio: 0.6, minZoomLevel: 0.6, maxZoomPixelRatio: 2, gestureSettingsMouse: { clickToZoom: false } })
    viewer.current = v
    v.addHandler('open', () => { ready.current = true; pending.current?.() })
    return () => { v.destroy(); viewer.current = null; ready.current = false }
  }, [dzi])
  useEffect(() => {
    const run = () => {
      const v = viewer.current; if (!v) return
      v.clearOverlays()
      for (const p of places) {
        if (p.image_x == null || p.image_y == null) continue  // 위치를 모르는 장소는 표시하지 않는다
        const el = document.createElement('div')
        const on = highlightIds.includes(p.place_id) || p.place_id === focusPlaceId
        el.className = 'map-pin' + (on ? ' on' : '')
        el.innerHTML = `<span class="dot"></span><span class="name">${p.name_hanja ?? ''} ${p.name_ko ?? ''}</span>`
        v.addOverlay({ element: el, location: v.viewport.imageToViewportCoordinates(p.image_x, p.image_y), placement: OpenSeadragon.Placement.CENTER })
      }
      const target = places.find(p => p.place_id === focusPlaceId && p.image_x != null)
      if (target && mode !== 'overview') {
        const pt = v.viewport.imageToViewportCoordinates(target.image_x!, target.image_y!)
        v.viewport.panTo(pt); v.viewport.zoomTo(v.viewport.getHomeZoom() * 3.2)
      } else if (mode === 'overview' || mode === 'hold_previous' && !focusPlaceId) {
        if (mode === 'overview') v.viewport.goHome()
      }
    }
    if (ready.current) run(); else pending.current = run
  }, [places, focusPlaceId, highlightIds, mode])
  return <div className="map-host" role="img" aria-label="전주부지도(전주 172) 고지도"><div ref={host} style={{ width: '100%', height: '100%' }} /></div>
}
