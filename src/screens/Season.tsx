import { motion } from 'motion/react'
import { Icon } from '../components/Icon'
import { Avatar } from '../components/Avatar'
import { StampMark, stampDate } from '../components/StampMark'
import { useBackend } from '../lib/useBackend'
import { useNav } from '../lib/nav'
import { CATEGORY_LABEL, kmFromHilton, placeById, type Category } from '../data/places'
import { CAT_COLOR } from '../lib/mapIcons'
import { DISTRICTS, districtOf } from '../data/districts'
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
  const distCount = DISTRICTS.map((d) => ({ d, n: stamps.filter((x) => districtOf(placeById(x.id)!).id === d.id).length })).filter((x) => x.n)

  const share = async () => {
    const text = `Моя зима в Альфа Мэтче: ${s.stamps} ${plural(s.stamps, 'штамп', 'штампа', 'штампов')}, ${s.districts} ${plural(s.districts, 'район', 'района', 'районов')}, ${s.matches} ${plural(s.matches, 'мэтч', 'мэтча', 'мэтчей')}. Уровень ${lv.lvl} в Alfa Pass`
    try {
      if (navigator.share) await navigator.share({ title: 'Итоги сезона', text })
      else { await navigator.clipboard.writeText(text); nav.toast('Текст итогов скопирован') }
    } catch { /* человек закрыл окно */ }
  }

  const tiles = [
    { n: s.stamps, w: plural(s.stamps, 'штамп', 'штампа', 'штампов'), bg: 'var(--pink)', fg: '#4A1410', rot: -2 },
    { n: s.districts, w: plural(s.districts, 'район', 'района', 'районов'), bg: 'var(--lime)', fg: '#1F2A05', rot: 1.5 },
    { n: s.matches, w: plural(s.matches, 'мэтч', 'мэтча', 'мэтчей'), bg: 'var(--mint)', fg: '#0C3320', rot: -1 },
    { n: s.wants, w: '«хочу»', bg: 'var(--lilac)', fg: '#2A1446', rot: 2 },
  ]

  return (
    <div className="screen scroll pad season-page">
      <header className="row gap-16">
        <button className="icon-btn" aria-label="Назад" onClick={nav.back}><Icon n="back" s={24} w={2.4} /></button>
        <div className="col gap-2 grow">
          <span className="caps muted">Итоги сезона</span>
          <h1 className="h1">{SEASON.full}</h1>
        </div>
        <button className="icon-btn" aria-label="Поделиться" onClick={share}><Icon n="share" s={22} /></button>
      </header>

      <section className="season-poster">
        <div className="row gap-16 center-y">
          <Avatar u={me} size={72} />
          <div className="col gap-2">
            <b className="t-22">{me.name === 'Вы' ? 'Ваша зима' : `Зима ${me.name}`}</b>
            <span className="muted">Уровень {lv.lvl} в Alfa Pass, до конца сезона {daysLeft()} {plural(daysLeft(), 'день', 'дня', 'дней')}</span>
          </div>
        </div>
        <div className="season-tiles">
          {tiles.map((t, i) => (
            <motion.div key={i} className="season-tile" style={{ background: t.bg, color: t.fg }}
              initial={{ y: 30, opacity: 0, rotate: 0 }} animate={{ y: 0, opacity: 1, rotate: t.rot }} transition={{ type: 'spring', bounce: 0.45, delay: 0.08 * i }}>
              <b>{t.n}</b><span>{t.w}</span>
            </motion.div>
          ))}
        </div>
      </section>

      {catList.length > 0 && (
        <section className="card-block">
          <h2 className="h2">Ваш вкус этой зимой</h2>
          <div className="taste-bars">
            {catList.map(([c, n], i) => (
              <div key={c} className="taste-row">
                <span>{CATEGORY_LABEL[c]}</span>
                <div className="taste-track"><motion.i style={{ background: CAT_COLOR[c] }} initial={{ width: 0 }} animate={{ width: `${(n / catMax) * 100}%` }} transition={{ duration: 0.9, delay: 0.2 + i * 0.08, ease: [0.2, 0.7, 0.2, 1] }} /></div>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="grid-2 gap-16">
        <section className="card-block">
          <span className="caps muted">Чаще всего совпадали</span>
          {buddy ? (
            <div className="row gap-14 center-y">
              <Avatar u={buddy.f} size={56} />
              <div className="col gap-2"><b className="t-22">{buddy.f.name}</b><span className="muted">{buddy.n} {plural(buddy.n, 'общий выбор', 'общих выбора', 'общих выборов')}</span></div>
            </div>
          ) : <span className="muted">Свайпайте ленту, и здесь появится тот, с кем у вас общий вкус</span>}
        </section>
        <section className="card-block">
          <span className="caps muted">Самое смелое «хочу»</span>
          {far ? (
            <button className="col gap-2 left" onClick={() => nav.push({ kind: 'place', id: far.id })}>
              <b className="t-22 ellipsis">{far.name}</b>
              <span className="muted">{kmFromHilton(far.ll).toFixed(1).replace('.', ',')} км, самое далёкое</span>
            </button>
          ) : <span className="muted">Пока нет ни одного «хочу»</span>}
        </section>
      </div>

      {stamps.length > 0 && (
        <section className="card-block">
          <div className="row between baseline">
            <h2 className="h2">Штампы сезона</h2>
            <span className="muted">{distCount.map((x) => `${x.d.name} ${x.n}`).join(', ')}</span>
          </div>
          <div className="season-stamps">
            {stamps.map((x, i) => {
              const p = placeById(x.id)!, d = districtOf(p)
              return <StampMark key={x.id} name={p.name} ring={d.name} date={stampDate(x.at)} color={d.color} ink={d.ink} size="7.5rem" rot={[-8, 5, -3, 9, -6][i % 5]} />
            })}
          </div>
        </section>
      )}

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
