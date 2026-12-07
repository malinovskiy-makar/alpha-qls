import { useState } from 'react'
import { AnimatePresence } from 'motion/react'
import { Icon } from '../components/Icon'
import { DistrictMap } from '../components/DistrictMap'
import { useBackend } from '../lib/useBackend'
import { useNav } from '../lib/nav'
import { activeDistricts, districtOf, type District } from '../data/districts'
import { placeById } from '../data/places'
import { DistrictSheet } from './Profile'
import { plural } from './Feed'

/** Полноэкранная карта паспорта: районы Москвы окрашены по прогрессу штампов */
export function Districts() {
  const b = useBackend()
  const nav = useNav()
  const [pick, setPick] = useState<District | null>(null)
  const stamps = b.stamps()
  const counts = new Map<string, number>()
  stamps.forEach((x) => { const d = districtOf(placeById(x.id)!); counts.set(d.id, (counts.get(d.id) ?? 0) + 1) })
  const dists = activeDistricts()
  const own = dists.filter((d) => (counts.get(d.id) ?? 0) >= d.goal).length
  const started = dists.filter((d) => { const n = counts.get(d.id) ?? 0; return n > 0 && n < d.goal }).length
  return (
    <div className="screen scroll pad districts-page">
      <header className="row gap-16 center-y">
        <button className="icon-btn" aria-label="Назад" onClick={nav.back}><Icon n="back" s={24} w={2.4} /></button>
        <div className="col gap-2">
          <h1 className="h1">Паспорт знатока города</h1>
          <span className="muted">{stamps.length} {plural(stamps.length, 'штамп', 'штампа', 'штампов')} в {counts.size} из {dists.length} районов</span>
        </div>
      </header>
      <div className="dm-legend">
        <span><i className="done" />Свой район, {own}</span>
        <span><i className="part" />Начали, {started}</span>
        <span><i className="none" />Ещё нет штампов, {dists.length - own - started}</span>
      </div>
      <div className="dm-box">
        <DistrictMap counts={counts} onPick={setPick} />
      </div>
      <p className="muted center">Нажмите на район: какие места там есть и сколько штампов осталось до титула</p>
      <AnimatePresence>
        {pick && <DistrictSheet key={pick.id} d={pick} mine={stamps.filter((x) => districtOf(placeById(x.id)!).id === pick.id)} onClose={() => setPick(null)} />}
      </AnimatePresence>
    </div>
  )
}
