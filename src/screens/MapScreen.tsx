import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import * as maplibregl from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import 'maplibre-gl/dist/maplibre-gl.css'
import { Icon } from '../components/Icon'
import { Photo } from '../components/Photo'
import { Sticker } from '../components/Sticker'
import { useBackend } from '../lib/useBackend'
import { useNav } from '../lib/nav'
import { sound } from '../lib/feedback'
import { heatData, mapStyle } from '../lib/mapStyle'
import { CATEGORY_LABEL, HILTON, photoUrl, type Category, type Place } from '../data/places'

maplibregl.setWorkerUrl(workerUrl)

const CAT_COLOR: Record<Category, string> = {
  food: '#FFCF99', bar: '#D6F09A', coffee: '#9EDFFF', active: '#A0FAC6', culture: '#DFBFFF',
  show: '#9EDFFF', banya: '#FFCAC7', walk: '#A0FAC6', workshop: '#FFCF99', karaoke: '#DFBFFF',
}
const MAX_PINS = 12

export function MapScreen({ active }: { active: boolean }) {
  const b = useBackend()
  const nav = useNav()
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<maplibregl.Map | null>(null)
  const markers = useRef(new Map<string, maplibregl.Marker>())
  const flown = useRef(false)
  const skipEase = useRef(false)
  const ready = useRef(false) // m.loaded() ложно, пока грузятся тайлы, поэтому помним само событие load
  const [failed, setFailed] = useState(false)
  const [sel, setSel] = useState<string | null>(null)
  const [cat, setCat] = useState<Category | 'liked' | null>(null)
  const [q, setQ] = useState('')
  const [is3d, setIs3d] = useState(true)
  const reactions = b.myReactions()

  const visible = useMemo(() => {
    const s = q.trim().toLowerCase()
    return b.places().filter((p) =>
      (!cat || (cat === 'liked' ? reactions[p.id] === 'want' : p.category === cat)) &&
      (!s || p.name.toLowerCase().includes(s) || p.type.toLowerCase().includes(s)))
  }, [b, cat, q, reactions])

  const cats = useMemo(() => {
    const set = new Set(b.places().map((p) => p.category).filter(Boolean) as Category[])
    return (Object.keys(CATEGORY_LABEL) as Category[]).filter((c) => set.has(c))
  }, [b])

  // Создаём карту один раз
  useEffect(() => {
    if (!box.current || map.current) return
    try {
      const base = new URL('./', location.href).href
      const m = new maplibregl.Map({
        container: box.current, style: mapStyle(base), center: HILTON, zoom: 11.8, pitch: 0, bearing: 0,
        maxPitch: 65, minZoom: 10, maxZoom: 17.5, attributionControl: { compact: true }, fadeDuration: 150,
      })
      m.on('load', () => {
        ready.current = true
        ;(m.getSource('heat') as maplibregl.GeoJSONSource).setData(heatData(b.places()))
      })
      m.on('error', (e: maplibregl.ErrorEvent) => console.warn('map', e.error?.message))
      map.current = m
    } catch (err) {
      console.warn('WebGL недоступен', err)
      setFailed(true)
    }
    return () => { map.current?.remove(); map.current = null }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Перелёт камеры при первом открытии вкладки
  useEffect(() => {
    const m = map.current
    if (!active || !m) return
    m.resize()
    if (flown.current) return
    flown.current = true
    const go = () => m.flyTo({ center: [37.6575, 55.7695], zoom: 14.6, pitch: 52, bearing: -12, duration: 2400, essential: true })
    if (ready.current) go(); else m.once('load', go)
  }, [active])

  // Маркеры: большие фото-кружки для ближайших мест, остальные — точками
  useEffect(() => {
    const m = map.current
    if (!m) return
    const draw = () => {
      const c = m.getCenter()
      const sorted = [...visible].sort((a, z) => dist(a.ll, c) - dist(z.ll, c))
      const pins = sorted.slice(0, MAX_PINS)
      if (sel && !pins.some((p) => p.id === sel)) { const s = visible.find((p) => p.id === sel); if (s) pins.push(s) }
      const keep = new Set(pins.map((p) => p.id))
      markers.current.forEach((mk, id) => { if (!keep.has(id)) { mk.remove(); markers.current.delete(id) } })
      pins.forEach((p) => {
        let mk = markers.current.get(p.id)
        if (!mk) {
          const el = document.createElement('button')
          el.className = 'map-pin'
          el.setAttribute('aria-label', p.name)
          el.style.setProperty('--pin', p.category ? CAT_COLOR[p.category] : '#F2F3F5')
          const img = document.createElement('img')
          img.src = photoUrl(p)
          img.alt = ''
          img.onerror = () => { img.remove(); el.textContent = p.type.slice(0, 1) }
          el.appendChild(img)
          el.addEventListener('click', (e) => { e.stopPropagation(); sound.tap(); setSel(p.id) })
          mk = new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat(p.ll).addTo(m)
          markers.current.set(p.id, mk)
        }
        const el = mk.getElement()
        el.classList.toggle('on', p.id === sel)
        el.classList.toggle('liked', reactions[p.id] === 'want')
      })
      const dots = sorted.slice(MAX_PINS).filter((p) => p.id !== sel)
      const src = m.getSource('dots') as maplibregl.GeoJSONSource | undefined
      src?.setData({
        type: 'FeatureCollection',
        features: dots.map((p) => ({ type: 'Feature', properties: { id: p.id, c: p.category ? CAT_COLOR[p.category] : '#F2F3F5' }, geometry: { type: 'Point', coordinates: p.ll } })),
      })
    }
    if (ready.current) draw(); else m.once('load', draw)
    m.on('moveend', draw)
    const onDot = (e: maplibregl.MapLayerMouseEvent) => { const id = e.features?.[0]?.properties?.id; if (id) { sound.tap(); setSel(String(id)) } }
    m.on('click', 'dots', onDot)
    const onMap = (e: maplibregl.MapMouseEvent) => { if (!m.queryRenderedFeatures(e.point, { layers: ['dots'] }).length) setSel(null) }
    m.on('click', onMap)
    return () => { m.off('moveend', draw); m.off('click', 'dots', onDot); m.off('click', onMap) }
  }, [visible, sel, reactions])

  const selected = sel ? b.places().find((p) => p.id === sel) : undefined

  // «Показать на карте» со страницы места: сбрасываем фильтры и выделяем место
  useEffect(() => {
    if (!nav.mapFocus) return
    flown.current = true
    skipEase.current = sel !== nav.mapFocus.id
    setCat(null); setQ(''); setSel(nav.mapFocus.id)
    const p = b.places().find((x) => x.id === nav.mapFocus!.id)
    const m = map.current
    if (p && m) { const go = () => m.flyTo({ center: p.ll, zoom: 15.4, pitch: is3d ? 52 : 0, bearing: is3d ? -12 : 0, offset: [0, -120], duration: 1600 }); if (ready.current) go(); else m.once('load', go) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nav.mapFocus])

  useEffect(() => {
    if (skipEase.current) { skipEase.current = false; return }
    if (selected && map.current) map.current.easeTo({ center: selected.ll, offset: [0, -120], duration: 600 })
  }, [selected])

  const toggle3d = () => {
    const m = map.current
    if (!m) return
    const next = !is3d
    setIs3d(next)
    m.easeTo({ pitch: next ? 52 : 0, bearing: next ? -12 : 0, zoom: next ? Math.max(m.getZoom(), 14.6) : m.getZoom(), duration: 900 })
  }

  return (
    <div className="screen map-screen">
      {failed ? (
        <div className="empty"><Sticker bg="var(--peach)" fg="#3A2208" size="l">Карта не загрузилась</Sticker><p className="muted">На этом устройстве не работает WebGL. Места доступны в ленте и лайках.</p></div>
      ) : (
        <div ref={box} className="map-box" />
      )}
      <div className="map-fade" aria-hidden="true" />

      <div className="map-top">
        <label className="search">
          <Icon n="search" s={22} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Куда пойдём?" aria-label="Поиск места" />
          {q && <button className="link-btn" onClick={() => setQ('')} aria-label="Очистить"><Icon n="x" s={18} /></button>}
        </label>
        <button className={`icon-btn glass l ${is3d ? 'on' : ''}`} aria-pressed={is3d} aria-label="Объёмная карта" onClick={toggle3d}><b>3D</b></button>
      </div>
      <div className="map-chips">
        <button className={`chip-toggle glass ${!cat ? 'on' : ''}`} onClick={() => setCat(null)}>Все</button>
        <button className={`chip-toggle glass ${cat === 'liked' ? 'on' : ''}`} onClick={() => setCat(cat === 'liked' ? null : 'liked')}><Icon n="heart" s={16} /> Мои «хочу»</button>
        {cats.map((c) => (
          <button key={c} className={`chip-toggle glass ${cat === c ? 'on' : ''}`} onClick={() => setCat(cat === c ? null : c)}>{CATEGORY_LABEL[c]}</button>
        ))}
      </div>
      <div className="map-legend"><i />Где сегодня хотят пойти</div>
      <button className="icon-btn glass l map-locate" aria-label="К отелю" onClick={() => map.current?.flyTo({ center: [37.6575, 55.7695], zoom: 14.6, pitch: is3d ? 52 : 0, bearing: is3d ? -12 : 0, duration: 1200 })}>
        <Icon n="locate" s={24} />
      </button>

      <AnimatePresence>
        {selected && <MapSheet key={selected.id} p={selected} liked={reactions[selected.id] === 'want'}
          onLike={() => {
            const mm = b.react(selected.id, reactions[selected.id] === 'want' ? null : 'want')
            sound.want()
            if (mm) { sound.match(); nav.toast(`Мэтч! ${mm.friends.map((f) => f.name).join(', ')} тоже хотят сюда`) }
          }}
          onOpen={() => nav.push({ kind: 'place', id: selected.id })} />}
      </AnimatePresence>
    </div>
  )
}

function MapSheet({ p, liked, onLike, onOpen }: { p: Place; liked: boolean; onLike: () => void; onOpen: () => void }) {
  const routeUrl = `https://yandex.ru/maps/?rtext=~${p.ll[1]},${p.ll[0]}&rtt=mt`
  return (
    <motion.section className="map-sheet" aria-label="Выбранное место"
      initial={{ y: '110%' }} animate={{ y: 0 }} exit={{ y: '110%' }} transition={{ type: 'spring', bounce: 0.12, visualDuration: 0.38 }}>
      <i className="sheet-handle" aria-hidden="true" />
      <div className="row gap-18 center-y">
        <Photo p={p} className="sheet-photo sticker-frame" />
        <div className="col gap-6 grow min0">
          <Sticker size="s" bg={p.category ? CAT_COLOR[p.category] : 'var(--lilac)'} rot={-2}>{p.type}{p.event ? ` · ${p.event}` : p.hours ? ` · ${p.hours}` : ''}</Sticker>
          <b className="t-28 ellipsis">{p.name}</b>
          <span className="muted">{[p.dist, p.price, p.tags[0]].filter(Boolean).join(' · ')}</span>
        </div>
      </div>
      <div className="muted row gap-10"><Icon n="nfc" s={18} /> Штамп в паспорт района: NFC-метка на входе</div>
      <div className="grid-3">
        <button className={`btn ${liked ? 'want-on' : 'want'}`} onClick={onLike}><Icon n="heart" s={20} /> {liked ? 'В лайках' : 'Хочу'}</button>
        <a className="btn light" href={routeUrl} target="_blank" rel="noreferrer"><Icon n="route" s={20} /> Маршрут</a>
        <button className="btn ghost" onClick={onOpen}>Подробнее</button>
      </div>
    </motion.section>
  )
}

function dist(a: [number, number], c: { lng: number; lat: number }) {
  const dx = (a[0] - c.lng) * Math.cos((c.lat * Math.PI) / 180)
  const dy = a[1] - c.lat
  return dx * dx + dy * dy
}
