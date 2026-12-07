import { useEffect, useRef, useState } from 'react'
import { animate, motion, useInView } from 'motion/react'
import { DistrictMap } from '../components/DistrictMap'
import { celebrate, clearConfetti } from '../lib/feedback'
import { Icon } from '../components/Icon'
import { Avatar } from '../components/Avatar'
import { StampMark, stampDate } from '../components/StampMark'
import { useBackend } from '../lib/useBackend'
import { useNav } from '../lib/nav'
import { CATEGORY_LABEL, kmFromHilton, placeById, type Category } from '../data/places'
import { activeDistricts, districtOf } from '../data/districts'
import { SEASON, daysLeft, levelOf } from '../data/pass'
import { plural } from './Feed'

// Итоги сезона: короткий «постер» из того, что человек уже сделал в Мэтче
export function Season() {
  const b = useBackend()
  const nav = useNav()
  const me = b.me()
  const s = b.stats()
  const lv = levelOf(b.xp())
  const stamps = b.stamps()
  const matches = b.matches()
  const r = b.myReactions()
  const wants = Object.entries(r).filter(([, v]) => v === 'want').map(([id]) => placeById(id)!).filter(Boolean)

  const cats: Partial<Record<Category, number>> = {}
  wants.forEach((p) => p.category && (cats[p.category] = (cats[p.category] ?? 0) + 1))
  stamps.forEach((x) => { const p = placeById(x.id); if (p?.category) cats[p.category] = (cats[p.category] ?? 0) + 2 })
  const catList = (Object.entries(cats) as [Category, number][]).sort((a, z) => z[1] - a[1]).slice(0, 5)
  const catMax = catList[0]?.[1] ?? 1

  const buddies = new Map<string, { f: (typeof matches)[number]['friends'][number]; n: number }>()
  matches.forEach((m) => m.friends.forEach((f) => buddies.set(f.id, { f, n: (buddies.get(f.id)?.n ?? 0) + 1 })))
  stamps.forEach((x) => x.with.forEach((id) => { const f = b.friend(id); if (f) buddies.set(id, { f, n: (buddies.get(id)?.n ?? 0) + 1 }) }))
  const buddy = [...buddies.values()].sort((a, z) => z.n - a.n)[0]

  const far = [...wants].sort((a, z) => kmFromHilton(z.ll) - kmFromHilton(a.ll))[0]
  const distCount = activeDistricts().map((d) => ({ d, n: stamps.filter((x) => districtOf(placeById(x.id)!).id === d.id).length })).filter((x) => x.n)

  const share = async () => {
    const text = `Моя зима в Альфа Мэтче: ${s.stamps} ${plural(s.stamps, 'штамп', 'штампа', 'штампов')}, ${s.districts} ${plural(s.districts, 'район', 'района', 'районов')}, ${s.matches} ${plural(s.matches, 'мэтч', 'мэтча', 'мэтчей')}. Уровень ${lv.lvl} в Alfa Pass`
    try {
      if (navigator.share) await navigator.share({ title: 'Итоги сезона', text })
      else { await navigator.clipboard.writeText(text); nav.toast('Текст итогов скопирован') }
    } catch { /* человек закрыл окно */ }
  }


  const nopes = Object.values(r).filter((v) => v === 'nope').length
  const counts = new Map<string, number>()
  stamps.forEach((x) => { const d = districtOf(placeById(x.id)!); counts.set(d.id, (counts.get(d.id) ?? 0) + 1) })
  const topCat = catList[0]?.[0]
  useEffect(() => { const t = setTimeout(() => celebrate(0.5, 0.25), 350); return () => { clearTimeout(t); clearConfetti() } }, [])

  return (
    <div className="screen scroll pad season-page wrapped">
      <header className="row gap-16 center-y">
        <button className="icon-btn" aria-label="Назад" onClick={nav.back}><Icon n="back" s={24} w={2.4} /></button>
        <div className="col gap-2 grow">
          <span className="caps muted">Итоги сезона</span>
          <h1 className="h1">{SEASON.full}</h1>
        </div>
        <button className="icon-btn" aria-label="Поделиться" onClick={share}><Icon n="share" s={22} /></button>
      </header>

      <Story bg="var(--red)" fg="#fff" i={0}>
        <div className="row gap-16 center-y">
          <Avatar u={me} size={84} ring="#fff" />
          <span className="w-chip">Уровень {lv.lvl} в Alfa Pass</span>
        </div>
        <h2 className="w-huge">{me.name === 'Вы' ? 'Твоя зима' : `Зима: ${me.name}`}<br />в Альфа Мэтче</h2>
        <span className="w-sub">До конца сезона {daysLeft()} {plural(daysLeft(), 'день', 'дня', 'дней')}. Листай вниз</span>
      </Story>

      <Story bg="#FFD43B" fg="#1E1A02" i={1}>
        <span className="w-kicker">Свайпы</span>
        <b className="w-num"><Count to={s.wants} /></b>
        <span className="w-big">раз «хочу»</span>
        <span className="w-sub">и {nopes} раз «не моё». Лента запомнила твой вкус</span>
      </Story>

      <Story bg="#3CDC84" fg="#062814" i={2}>
        <span className="w-kicker">Мэтчи</span>
        <b className="w-num"><Count to={s.matches} /></b>
        <span className="w-big">{plural(s.matches, 'совпадение', 'совпадения', 'совпадений')} с друзьями</span>
        {buddy ? (
          <div className="row gap-14 center-y w-row">
            <Avatar u={buddy.f} size={64} ring="#062814" />
            <span className="w-sub"><b>{buddy.f.name}</b>: чаще всех хотели в одни места, {buddy.n} {plural(buddy.n, 'раз', 'раза', 'раз')}</span>
          </div>
        ) : <span className="w-sub">Свайпай ленту, и здесь появится тот, с кем у тебя общий вкус</span>}
      </Story>

      {topCat && (
        <Story bg="#B57BFF" fg="#1A0636" i={3}>
          <span className="w-kicker">Твой вкус</span>
          <b className="w-big xl">{CATEGORY_LABEL[topCat]}</b>
          <div className="taste-bars w-bars">
            {catList.map(([c, n], k) => (
              <div key={c} className="taste-row">
                <span>{CATEGORY_LABEL[c]}</span>
                <div className="taste-track"><motion.i style={{ background: k ? 'rgba(26,6,54,.55)' : '#1A0636' }} initial={{ width: 0 }} whileInView={{ width: `${(n / catMax) * 100}%` }} viewport={{ once: true }} transition={{ duration: 0.9, delay: 0.1 + k * 0.08, ease: [0.2, 0.7, 0.2, 1] }} /></div>
              </div>
            ))}
          </div>
          {far && <button className="w-sub left" onClick={() => nav.push({ kind: 'place', id: far.id })}>Самое смелое «хочу»: <b>{far.name}</b></button>}
        </Story>
      )}

      <Story bg="#F7F7F9" fg="#121213" i={4}>
        <span className="w-kicker red">Паспорт знатока города</span>
        <div className="row gap-24 wrap">
          <div className="col"><b className="w-num s"><Count to={s.stamps} /></b><span className="w-big">{plural(s.stamps, 'штамп', 'штампа', 'штампов')}</span></div>
          <div className="col"><b className="w-num s"><Count to={s.districts} /></b><span className="w-big">{plural(s.districts, 'район', 'района', 'районов')}</span></div>
        </div>
        {stamps.length > 0 && (
          <div className="season-stamps">
            {stamps.slice(-6).map((x, k) => {
              const p = placeById(x.id)!, d = districtOf(p)
              return <StampMark key={x.id} name={p.name} ring={d.name} date={stampDate(x.at)} color={d.color} ink={d.ink} size="7rem" rot={[-8, 5, -3, 9, -6, 4][k % 6]} />
            })}
          </div>
        )}
        {distCount.length > 0 && <div className="w-map"><DistrictMap counts={counts} labels={false} /></div>}
      </Story>

      <button className="btn red w-share" onClick={share}><Icon n="share" s={22} /> Поделиться итогами</button>
      <section className="year-card">
        <Icon n="cal" s={26} />
        <div className="col gap-2">
          <b>Итоги года соберём 31 декабря</b>
          <span className="muted">Все штампы, районы и люди, с которыми вы встречались, на одной карте</span>
        </div>
      </section>
    </div>
  )
}

/** Карточка итогов: яркий фон, выезжает при прокрутке */
function Story({ bg, fg, i, children }: { bg: string; fg: string; i: number; children: React.ReactNode }) {
  return (
    <motion.section className="w-story" style={{ background: bg, color: fg }}
      initial={{ y: 60, opacity: 0, scale: 0.96 }} whileInView={{ y: 0, opacity: 1, scale: 1 }} viewport={{ once: true, amount: 0.25 }}
      transition={{ type: 'spring', bounce: 0.35, visualDuration: 0.6, delay: i === 0 ? 0.05 : 0 }}>
      {children}
    </motion.section>
  )
}

/** Число набегает от нуля, когда карточка появилась */
function Count({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })
  const [v, setV] = useState(0)
  useEffect(() => {
    if (!inView) return
    const c = animate(0, to, { duration: Math.min(1.6, 0.5 + to / 40), ease: [0.2, 0.7, 0.2, 1], onUpdate: (x) => setV(Math.round(x)) })
    return () => c.stop()
  }, [inView, to])
  return <span ref={ref}>{v}</span>
}
