import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, type PanInfo } from 'motion/react'
import * as maplibregl from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import 'maplibre-gl/dist/maplibre-gl.css'
import type { FeatureCollection, Point } from 'geojson'
import { Icon } from '../components/Icon'
import { Photo } from '../components/Photo'
import { Sticker } from '../components/Sticker'
import { AlfaMark } from '../components/Brand'
import { AvatarStack } from '../components/Avatar'
import { useBackend } from '../lib/useBackend'
import { useNav } from '../lib/nav'
import { sound } from '../lib/feedback'
import { heatData, mapStyle } from '../lib/mapStyle'
import { addBaseIcons, CAT_COLOR, placeImages, selPin } from '../lib/mapIcons'
import { CATEGORY_LABEL, HILTON, photoCount, photoUrl, routeUrl, type Category, type Place, fromWhere } from '../data/places'
import { NO_FILTERS, filtersCount, passes, type Filters } from '../data/facets'
import { FilterSheet } from './Feed'

maplibregl.setWorkerUrl(workerUrl)

const HOME = { center: [37.6565, 55.7712] as [number, number], zoom: 15.35, pitch: 58, bearing: -14 }
const EMPTY: FeatureCollection = { type: 'FeatureCollection', features: [] }

// Поиск понимает и «коч», и «koch»: сравниваем латиницей
const TR: Record<string, string> = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' }
const lat = (s: string) => s.toLowerCase().replace(/[а-яё]/g, (c) => TR[c] ?? c).replace(/[^a-z0-9]+/g, ' ')

/** «Сб, 12 декабря · 19:00» → «12 дек · 19:00» — коротко для подписи на карте */
function shortWhen(e?: string) {
  if (!e) return undefined
  const m = e.match(/(\d{1,2})\s+([а-яё]{3})[а-яё]*(?:\s*[·,]\s*(\d{1,2}:\d{2}))?/i)
  if (m) return `${m[1]} ${m[2]}${m[3] ? ', ' + m[3] : ''}`
  return e.length > 18 ? undefined : e
}

/** Фото-пин и плашка для каждой точки: сначала заглушка цвета категории, фото догружается само */
function registerImages(m: maplibregl.Map, data: FeatureCollection) {
  for (const f of data.features) {
    const q = f.properties as { id: string; cat: Category; url: string; name: string; sub: string; pct: number; partner: boolean; match: boolean; liked: boolean }
    placeImages(m, q)
  }
}

export function MapScreen({ active }: { active: boolean }) {
  const b = useBackend()
  const nav = useNav()
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<maplibregl.Map | null>(null)
  const ready = useRef(false)
  const flown = useRef(false)
  const compass = useRef<HTMLSpanElement>(null)
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)
  const [sel, setSel] = useState<string | null>(null)
  const selRef = useRef(sel)
  selRef.current = sel
  const [cat, setCat] = useState<Category | 'liked' | 'match' | 'partner' | null>(null)
  const [q, setQ] = useState('')
  const [searching, setSearching] = useState(false)
  const [is3d, setIs3d] = useState(true)
  const [sheetBig, setSheetBig] = useState(false)
  const [far, setFar] = useState(true) // издалека видно свечение — показываем легенду
  const reactions = b.myReactions()
  const places = b.places()
  const matchList = b.matches()
  const matchBy = useMemo(() => new Map(matchList.map((m) => [m.place.id, m])), [matchList])
  const [f, setF] = useState<Filters>(NO_FILTERS)
  const [filterOpen, setFilterOpen] = useState(false)

  const visible = useMemo(() => places.filter((p) => (f === NO_FILTERS || passes(p, f)) && (!cat || (cat === 'liked' ? reactions[p.id] === 'want' : cat === 'match' ? matchBy.has(p.id) : cat === 'partner' ? !!p.partner : p.category === cat))), [places, cat, reactions, matchBy, f])

  const cats = useMemo(() => {
    const set = new Set(places.map((p) => p.category).filter(Boolean) as Category[])
    return (Object.keys(CATEGORY_LABEL) as Category[]).filter((c) => set.has(c))
  }, [places])

  const results = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return []
    const l = lat(s).trim()
    const score = (p: Place) => {
      const name = p.name.toLowerCase()
      if (name.startsWith(s) || lat(name).startsWith(l)) return 0
      if (name.includes(s) || lat(name).includes(l)) return 1
      if (p.type.toLowerCase().includes(s) || (p.category && CATEGORY_LABEL[p.category].toLowerCase().includes(s))) return 2
      if (p.tags.some((t) => t.toLowerCase().includes(s)) || (p.metro ?? '').toLowerCase().includes(s)) return 3
      return 9
    }
    return places.map((p) => ({ p, k: score(p) })).filter((x) => x.k < 9).sort((a, z) => a.k - z.k).slice(0, 6).map((x) => x.p)
  }, [places, q])

  const data = useMemo<FeatureCollection>(() => ({
    type: 'FeatureCollection',
    features: visible.map((p, i) => ({
      type: 'Feature',
      // rank: кто первым получает место под пин. Мэтчи, мои «хочу», партнёры и крупные события, события, остальные
      properties: (() => {
        const m = matchBy.get(p.id)
        const liked = reactions[p.id] === 'want'
        const big = !!(p.partner || p.big)
        const sub = m ? `Мэтч: ${m.friends.map((x) => x.name).join(', ')}` : shortWhen(p.event) ?? p.type
        return { id: p.id, cat: p.category ?? 'culture', name: p.name, liked, big, match: !!m, partner: !!p.partner, url: photoUrl(p), pct: b.compat(p.id), img: `ph-${p.id}`, bb: `bb-${p.id}`, rank: (m ? 0 : liked ? 1 : big ? 2 : p.event ? 3 : 4) + i / 1000, sub }
      })(),
      geometry: { type: 'Point', coordinates: p.ll },
    })),
  }), [visible, reactions, matchBy, b])
  const dataRef = useRef(data)
  dataRef.current = data

  // Карта создаётся один раз и живёт, пока открыто приложение
  useEffect(() => {
    if (!box.current || map.current) return
    let m: maplibregl.Map
    try {
      m = new maplibregl.Map({
        container: box.current, style: mapStyle(new URL('./', location.href).href),
        center: HILTON, zoom: 12.4, pitch: 0, bearing: 0, maxPitch: 70, minZoom: 9.5, maxZoom: 18,
        attributionControl: false, fadeDuration: 120, pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
        maxBounds: [[37.25, 55.55], [38.05, 55.95]],
      })
    } catch (err) {
      console.warn('WebGL недоступен', err)
      setFailed(true)
      return
    }
    map.current = m
    if (location.search.includes('qa')) (window as unknown as { __map: maplibregl.Map }).__map = m // для автопроверки
    // Иконки нужны раньше, чем закончится загрузка стиля: добавляем по первому запросу
    let icons = false
    m.setMissingStyleImageResolver(() => { if (!icons) { icons = true; addBaseIcons(m) } })
    m.on('load', () => {
      if (!icons) { icons = true; addBaseIcons(m) }
      ;(m.getSource('heat') as maplibregl.GeoJSONSource).setData(heatData(b.places()))
      registerImages(m, dataRef.current)
      ;(m.getSource('places') as maplibregl.GeoJSONSource).setData(dataRef.current)
      ready.current = true
      setLoaded(true)
    })
    // Тайлов за пределами скачанного района нет — это ожидаемо, не шумим в консоль
    m.on('error', (e: maplibregl.ErrorEvent) => { if (!/parse the tile|Unimplemented type/.test(e.error?.message ?? '')) console.warn('map', e.error?.message) })

    // Тап: ищем ближайшее место в радиусе пальца — по пину или по точке
    m.on('click', (e) => {
      const r = 18
      const hits = m.queryRenderedFeatures([[e.point.x - r, e.point.y - r], [e.point.x + r, e.point.y + r]], { layers: ['sel', 'bubbles', 'pins', 'dots'] })
      if (hits.some((f) => f.layer.id === 'sel')) return
      let best: string | null = null, bd = Infinity
      for (const f of hits) {
        const pt = m.project((f.geometry as Point).coordinates as [number, number])
        const d = Math.hypot(pt.x - e.point.x, pt.y - e.point.y) - (f.layer.id === 'pins' ? 8 : 0)
        if (d < bd) { bd = d; best = String(f.properties?.id) }
      }
      if (best) { sound.tap(); setSel(best) } else setSel(null)
    })
    for (const l of ['pins', 'dots']) {
      m.on('mouseenter', l, () => { m.getCanvas().style.cursor = 'pointer' })
      m.on('mouseleave', l, () => { m.getCanvas().style.cursor = '' })
    }
    // Компас крутим напрямую, без перерисовки React на каждом кадре
    m.on('rotate', () => { if (compass.current) compass.current.style.transform = `rotate(${-m.getBearing()}deg)` })
    m.on('zoomend', () => setFar(m.getZoom() < 14))
    m.on('pitchend', () => setIs3d(m.getPitch() > 10))

    return () => { m.remove(); map.current = null; ready.current = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Данные мест: только при смене фильтра или лайка
  useEffect(() => {
    const m = map.current
    if (!loaded || !m) return
    registerImages(m, data)
    ;(m.getSource('places') as maplibregl.GeoJSONSource | undefined)?.setData(data)
  }, [data, loaded])

  // Перелёт камеры при первом открытии вкладки
  useEffect(() => {
    const m = map.current
    if (!active || !m) return
    m.resize()
    if (flown.current) return
    flown.current = true
    const go = () => m.flyTo({ ...HOME, duration: 2000, essential: true })
    if (ready.current) go(); else m.once('load', go)
  }, [active])

  const selected = sel ? places.find((p) => p.id === sel) : undefined

  // Выбранное место: большой пин (сразу цветной, потом с фото), обычный пин и точка этого места скрыты.
  // Камера двигается, только если место закрыто шторкой или ушло за край.
  useEffect(() => {
    const m = map.current
    if (!m || !loaded) return
    const src = m.getSource('sel') as maplibregl.GeoJSONSource
    const not = selected ? ['!=', ['get', 'id'], selected.id] : null
    m.setFilter('pins', not as maplibregl.FilterSpecification | null)
    m.setFilter('dots', not as maplibregl.FilterSpecification | null)
    m.setFilter('bubbles', not as maplibregl.FilterSpecification | null)
    if (!selected) { src.setData(EMPTY); return }
    const img = selPin(m, selected.id, photoCount(selected) ? photoUrl(selected) : undefined, selected.category)
    src.setData({ type: 'FeatureCollection', features: [{ type: 'Feature', properties: { img, name: selected.name }, geometry: { type: 'Point', coordinates: selected.ll } }] })
    // пин «выпрыгивает»: короткая пружина размера
    let raf = 0
    const t0 = performance.now()
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 280)
      const back = 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2)
      m.setLayoutProperty('sel', 'icon-size', 0.55 + 0.45 * back)
      if (k < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    const el = m.getContainer()
    const h = el.clientHeight, w = el.clientWidth
    const pt = m.project(selected.ll)
    const zoom = m.getZoom()
    // над точкой ещё пин высотой ~100 px, сверху поиск и фильтры, справа кнопки, снизу шторка
    const safe = pt.x > 90 && pt.x < w - 150 && pt.y > h * 0.34 && pt.y < h * 0.6
    if (!safe || zoom < 14) m.easeTo({ center: selected.ll, zoom: Math.max(zoom, 15.2), offset: [0, -h * 0.12], duration: 650 })
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sel, loaded])

  // Фильтр по категории: если подходящих мест почти не видно, показываем их все
  useEffect(() => {
    const m = map.current
    if (!m || !loaded || (!cat && f === NO_FILTERS)) return
    // выбранное место не из этой категории — закрываем его карточку, чтобы были видны результаты
    if (selRef.current && !visible.some((p) => p.id === selRef.current)) setSel(null)
    if (!visible.length) return
    // считаем по экрану, а не по границам карты: в наклоне они захватывают полгорода до горизонта
    const el = m.getContainer()
    const inView = visible.filter((p) => { const pt = m.project(p.ll); return pt.x > 0 && pt.x < el.clientWidth && pt.y > 230 && pt.y < el.clientHeight - 150 }).length
    if (inView >= Math.min(3, visible.length)) return
    const bb = new maplibregl.LngLatBounds(visible[0].ll, visible[0].ll)
    for (const p of visible) bb.extend(p.ll)
    // не ближе 13.6: так зоны активности и их подпись остаются видны
    m.fitBounds(bb, { padding: { top: 230, bottom: 160, left: 60, right: 120 }, maxZoom: 13.6, duration: 800 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cat, f, loaded])

  // «Показать на карте» со страницы места: сбрасываем фильтры и выделяем место
  useEffect(() => {
    if (!nav.mapFocus) return
    flown.current = true
    setCat(null); setQ(''); setSel(nav.mapFocus.id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nav.mapFocus])

  const zoomBy = (d: number) => map.current?.easeTo({ zoom: map.current.getZoom() + d, duration: 300 })
  const toggle3d = () => {
    const m = map.current
    if (!m) return
    const next = !is3d
    setIs3d(next)
    m.easeTo({ pitch: next ? 55 : 0, bearing: next ? -14 : 0, zoom: next ? Math.max(m.getZoom(), 15) : m.getZoom(), duration: 800 })
  }
  const north = () => map.current?.easeTo({ bearing: 0, duration: 500 })
  const home = () => { setSel(null); map.current?.flyTo({ ...HOME, pitch: is3d ? HOME.pitch : 0, bearing: is3d ? HOME.bearing : 0, duration: 1200 }) }
  const pick = (id: string) => { sound.tap(); setSel(id); setQ(''); setSearching(false); (document.activeElement as HTMLElement | null)?.blur() }

  return (
    <div className="screen map-screen">
      {failed ? (
        <div className="empty"><Sticker bg="var(--peach)" fg="#3A2208" size="l">Карта не загрузилась</Sticker><p className="muted">На этом устройстве не работает WebGL. Места доступны в ленте и лайках.</p></div>
      ) : (
        <div ref={box} className="map-box" />
      )}
      <div className="map-fade" aria-hidden="true" />

      <div className="map-top">
        <span className="alfa-badge s" aria-hidden="true"><AlfaMark s={20} color="#fff" /></span>
        <div className={`search ${searching && q ? 'open' : ''}`}>
          <label className="search-row">
            <Icon n="search" s={22} />
            <input value={q} onChange={(e) => setQ(e.target.value)} onFocus={() => setSearching(true)} onBlur={() => setTimeout(() => setSearching(false), 150)}
              placeholder="Куда пойдём? Место, кухня или метро" aria-label="Поиск места" enterKeyHint="search"
              onKeyDown={(e) => { if (e.key === 'Enter' && results[0]) pick(results[0].id); if (e.key === 'Escape') setQ('') }} />
            {q && <button className="link-btn" onClick={() => setQ('')} aria-label="Очистить"><Icon n="x" s={18} /></button>}
          </label>
          {searching && q && (
            <div className="search-results" role="listbox">
              {results.length ? results.map((p) => (
                <button key={p.id} className="search-item" role="option" aria-selected="false" onMouseDown={(e) => e.preventDefault()} onClick={() => pick(p.id)}>
                  <Photo p={p} className="search-thumb" />
                  <span className="col min0 grow">
                    <b className="ellipsis">{p.name}</b>
                    <span className="muted ellipsis">{[p.type, p.metro && `м. ${p.metro}`, p.dist].filter(Boolean).join(', ')}</span>
                  </span>
                  {reactions[p.id] === 'want' && <span className="search-heart"><Icon n="heart" s={14} /></span>}
                </button>
              )) : <div className="search-empty muted">Ничего не нашлось. Попробуйте «кофе», «бар» или станцию метро.</div>}
            </div>
          )}
        </div>
      </div>

      <div className="map-chips">
        <button className={`chip-toggle solid filter-chip ${filtersCount(f) ? 'on' : ''}`} onClick={() => setFilterOpen(true)} aria-label="Фильтры"><Icon n="filter" s={18} />{filtersCount(f) ? filtersCount(f) : 'Фильтры'}</button>
        <button className={`chip-toggle solid ${!cat ? 'on' : ''}`} onClick={() => setCat(null)}>Все {places.length}</button>
        <button className={`chip-toggle solid ${cat === 'match' ? 'on' : ''}`} onClick={() => setCat(cat === 'match' ? null : 'match')}><i className="chip-dot" style={{ background: 'var(--mint)' }} />Мэтчи с друзьями</button>
        <button className={`chip-toggle solid ${cat === 'liked' ? 'on' : ''}`} onClick={() => setCat(cat === 'liked' ? null : 'liked')}><Icon n="heart" s={16} /> Мои «хочу»</button>
        <button className={`chip-toggle solid ${cat === 'partner' ? 'on' : ''}`} onClick={() => setCat(cat === 'partner' ? null : 'partner')}><i className="chip-dot" style={{ background: 'var(--red)' }} />Партнёры Альфы</button>
        {cats.map((c) => (
          <button key={c} className={`chip-toggle solid ${cat === c ? 'on' : ''}`} onClick={() => setCat(cat === c ? null : c)}>
            <i className="chip-dot" style={{ background: CAT_COLOR[c] }} />{CATEGORY_LABEL[c]}
          </button>
        ))}
      </div>

      {cat && !visible.length && <div className="map-legend">{cat === 'liked' ? 'Пока нет «хочу». Отмечайте места в ленте' : cat === 'match' ? 'Мэтчей пока нет. Они появятся, когда друзья лайкнут то же, что и вы' : 'Под эти условия мест нет'}</div>}
      <AnimatePresence>
        {far && !selected && !(cat && !visible.length) && (
          <motion.div className="map-legend" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><i />Зоны активности</motion.div>
        )}
      </AnimatePresence>

      <span className="map-attrib">© OpenStreetMap</span>
      <div className={`map-controls ${selected && sheetBig ? 'hide' : ''}`}>
        <div className="ctrl-group">
          <button aria-label="Приблизить" onClick={() => zoomBy(1)}><Icon n="plus" s={24} /></button>
          <button aria-label="Отдалить" onClick={() => zoomBy(-1)}><Icon n="minus" s={24} /></button>
        </div>
        <button className={`ctrl ${is3d ? 'on' : ''}`} aria-pressed={is3d} aria-label="Объёмная карта" onClick={toggle3d}><b>3D</b></button>
        <button className="ctrl" aria-label="На север" onClick={north}><span ref={compass} className="compass"><i /></span></button>
        <button className="ctrl" aria-label="Вернуть карту" onClick={home}><Icon n="locate" s={24} /></button>
      </div>

      <AnimatePresence>
        {filterOpen && <FilterSheet f={f} all={places} onChange={setF} onClose={() => setFilterOpen(false)} />}
      </AnimatePresence>

      <AnimatePresence>
        {selected && <MapSheet key={selected.id} p={selected} liked={reactions[selected.id] === 'want'} big={sheetBig} setBig={setSheetBig}
          compat={b.compat(selected.id)} friends={matchBy.get(selected.id)?.friends ?? []}
          onClose={() => setSel(null)}
          onLike={() => {
            const liked = reactions[selected.id] === 'want'
            const mm = b.react(selected.id, liked ? null : 'want')
            if (!liked) sound.want()
            if (mm) { sound.match(); nav.toast(`Мэтч! ${mm.friends.map((f) => f.name).join(', ')} тоже хотят сюда`) }
          }}
          onOpen={() => nav.push({ kind: 'place', id: selected.id })} />}
      </AnimatePresence>
    </div>
  )
}

/** Шторка места как в Яндекс Картах: превью → половина экрана → полная страница места */
function MapSheet({ p, liked, big, setBig, onLike, onOpen, onClose, compat, friends }: { p: Place; liked: boolean; big: boolean; setBig: (v: boolean) => void; onLike: () => void; onOpen: () => void; onClose: () => void; compat: number; friends: { id: string; name: string; color: string }[] }) {
  useEffect(() => () => setBig(false), [setBig])
  const n = Math.min(photoCount(p), 3)
  const onDragEnd = (_: unknown, i: PanInfo) => {
    const up = i.offset.y < -50 || i.velocity.y < -450
    const down = i.offset.y > 50 || i.velocity.y > 450
    if (up) { if (big) onOpen(); else setBig(true) }
    else if (down) { if (big) setBig(false); else onClose() }
  }
  return (
    <motion.section className={`map-sheet ${big ? 'big' : ''}`} aria-label="Выбранное место" layout
      drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={0.3} dragMomentum={false} onDragEnd={onDragEnd}
      initial={{ y: '110%' }} animate={{ y: 0 }} exit={{ y: '110%' }} transition={{ type: 'spring', bounce: 0.1, visualDuration: 0.36 }}>
      <button className="sheet-grip" aria-label={big ? 'Свернуть' : 'Развернуть'} onClick={() => setBig(!big)}><i /></button>
      <motion.div layout="position" className="row gap-18 center-y">
        <Photo p={p} className="sheet-photo" />
        <div className="col gap-6 grow min0">
          <Sticker size="s" bg={p.category ? CAT_COLOR[p.category] : 'var(--lilac)'} rot={-2}>{p.type}</Sticker>
          <b className="t-28 ellipsis">{p.name}</b>
          <span className="muted ellipsis">{p.event ? `${p.event}, ` : ''}{p.dist} {fromWhere()}{p.price ? `, ${p.price}` : ''}</span>
        </div>
      </motion.div>
      <motion.div layout="position" className="sheet-badges">
        <span className="sb taste"><b>{compat}%</b> по вашему вкусу</span>
        {friends.length > 0 && <span className="sb match"><AvatarStack users={friends} size={26} ring="var(--mint)" />Мэтч: {friends.map((x) => x.name).join(', ')}</span>}
        {p.partner && <span className="sb alfa">Кешбэк 7% картой Альфы</span>}
        <span className="sb">{p.partner ? 'NFC-метка на входе' : 'Штамп по оплате картой'}</span>
      </motion.div>
      {big && (
        <motion.div className="col gap-16" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
          {n > 1 && <div className="sheet-photos" style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }}>{Array.from({ length: n }, (_, i) => <Photo key={i} p={p} i={i + 1} className="sheet-photos-img" />)}</div>}
          {p.about && <p className="sheet-about">{p.about}</p>}
          <div className="sheet-facts">
            <span><Icon n="pin" s={18} />{p.addr}</span>
            {p.hours && <span><Icon n="clock" s={18} />{p.hours}</span>}
            {p.tags.length > 0 && <span><Icon n="spark" s={18} />{p.tags.join(', ')}</span>}
          </div>
        </motion.div>
      )}
      <motion.div layout="position" className="grid-3">
        <button className={`btn ${liked ? 'want-on' : 'want'}`} onClick={onLike}><Icon n="heart" s={20} /> {liked ? 'В лайках' : 'Хочу'}</button>
        <a className="btn light" href={routeUrl(p)} target="_blank" rel="noreferrer"><Icon n="route" s={20} /> Маршрут</a>
        <button className="btn ghost" onClick={onOpen}>Подробнее</button>
      </motion.div>
    </motion.section>
  )
}
