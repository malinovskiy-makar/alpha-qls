import { useLayoutEffect, useRef, useState } from 'react'
import { AnimatePresence, animate, motion } from 'motion/react'
import { Icon } from '../components/Icon'
import { DistrictMap } from '../components/DistrictMap'
import { StampMark, stampDate } from '../components/StampMark'
import { useBackend } from '../lib/useBackend'
import { useNav } from '../lib/nav'
import { takeZoomFrom } from '../lib/zoom'
import { activeDistricts, districtOf, districtPlaces, type District } from '../data/districts'
import { placeById } from '../data/places'

/** Полноэкранная карта паспорта: один экран без прокрутки. Карта «вырастает» из превью в профиле,
 *  тап по району с местами показывает в ряд все его штампы: полученные в цвете, остальные серые. */
export function Districts() {
  const b = useBackend()
  const nav = useNav()
  const [pick, setPick] = useState<District | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const [from] = useState(takeZoomFrom)
  const stamps = b.stamps()
  const counts = new Map<string, number>()
  stamps.forEach((x) => { const d = districtOf(placeById(x.id)!); counts.set(d.id, (counts.get(d.id) ?? 0) + 1) })
  activeDistricts()

  // Карта плавно увеличивается из превью до полного экрана
  useLayoutEffect(() => {
    const el = box.current
    if (!el || !from || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const to = el.getBoundingClientRect()
    const sx = from.w / to.width, sy = from.h / to.height, s = Math.min(sx, sy)
    const x = from.x + from.w / 2 - (to.left + to.width / 2), y = from.y + from.h / 2 - (to.top + to.height / 2)
    el.style.transformOrigin = '50% 50%'
    void animate(el, { x: [x, 0], y: [y, 0], scale: [s, 1], borderRadius: ['1.5rem', '0rem'] }, { type: 'spring', bounce: 0.12, visualDuration: 0.55 })
  }, [from])

  const fade = from ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { delay: 0.25, duration: 0.3 } } : {}

  return (
    <div className="districts-page">
      <motion.div className="dz-bg" {...(from ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.35 } } : {})} />
      <motion.header className="dz-head" {...fade}>
        <button className="icon-btn" aria-label="Назад" onClick={nav.back}><Icon n="back" s={24} w={2.4} /></button>
        <h1 className="h1">Паспорт знатока города</h1>
      </motion.header>
      <div className="dz-map" ref={box}>
        <DistrictMap counts={counts} onPick={(d) => setPick(pick?.id === d.id ? null : d)} sel={pick?.id} />
      </div>
      <AnimatePresence>
        {pick && <DistrictStamps key={pick.id} d={pick} onClose={() => setPick(null)} />}
      </AnimatePresence>
    </div>
  )
}

/** Все штампы района в ряд: полученные горят цветом района, остальные видны серыми */
function DistrictStamps({ d, onClose }: { d: District; onClose: () => void }) {
  const b = useBackend()
  const nav = useNav()
  const got = new Map(b.stamps().map((x) => [x.id, x]))
  const list = districtPlaces(d.id)
  const places = [...list.filter((p) => got.has(p.id)), ...list.filter((p) => !got.has(p.id))]
  const have = places.filter((p) => got.has(p.id)).length
  return (
    <motion.section className="dz-panel" role="dialog" aria-label={d.name}
      initial={{ y: '110%' }} animate={{ y: 0 }} exit={{ y: '110%' }} transition={{ type: 'spring', bounce: 0.1, visualDuration: 0.35 }}>
      <div className="row between center-y">
        <div className="row gap-12 baseline">
          <h2 className="h2">{d.name}</h2>
          <span className="dz-count"><b>{have}</b> из {places.length}</span>
        </div>
        <button className="icon-btn s" aria-label="Закрыть" onClick={onClose}><Icon n="x" s={20} w={2.4} /></button>
      </div>
      <div className="dz-row">
        {places.map((p, i) => {
          const st = got.get(p.id)
          return (
            <motion.button key={p.id} className={`dz-stamp ${st ? 'on' : ''}`} onClick={() => nav.push({ kind: 'place', id: p.id })}
              initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', bounce: 0.4, delay: Math.min(i, 8) * 0.04 }}>
              <StampMark name={p.name} ring={d.name} date={st ? stampDate(st.at) : 'ещё нет'} color={st ? d.color : '#2C2B31'} ink={st ? d.ink : '#6F6E78'}
                size="7.5rem" rot={st ? [-7, 5, -3, 8][i % 4] : 0} rough={!!st} />
              <b className="ellipsis2">{p.name}</b>
            </motion.button>
          )
        })}
      </div>
    </motion.section>
  )
}
