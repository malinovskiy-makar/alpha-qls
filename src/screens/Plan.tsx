import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { Photo } from '../components/Photo'
import { Icon } from '../components/Icon'
import { Sticker } from '../components/Sticker'
import { useBackend } from '../lib/useBackend'
import { useNav } from '../lib/nav'
import { celebrate, sound } from '../lib/feedback'
import { placeById } from '../data/places'

const DAY_BG = ['var(--pink)', 'var(--mint)', 'var(--sky)', 'var(--lilac)']
const DAY_ROT = [-3, 2, -2, 3]

// «Когда идём?» — голосование за вечер после мэтча. Даты считаются от сегодняшнего дня.
export function Plan({ id }: { id: string }) {
  const b = useBackend()
  const nav = useNav()
  const p = placeById(id)
  const [done, setDone] = useState(false)
  if (!p) return null
  const plan = b.plan(id)
  const friends = b.friendsWanting(id)
  const people = [{ id: 'me', name: b.me().name, color: '#F2F3F5' }, ...friends]
  const byId = new Map(people.map((x) => [x.id, x]))
  const best = [...plan.slots].sort((a, c) => c.votes.length - a.votes.length)[0]
  const answered = new Set(plan.slots.flatMap((s) => s.votes)).size
  const agreed = plan.slots.find((s) => s.id === plan.agreed)

  const agree = () => {
    b.agree(id, best.id)
    sound.match()
    celebrate(0.5, 0.35)
    setDone(true)
  }

  return (
    <div className="screen scroll pad plan">
      <header className="row gap-16">
        <button className="icon-btn" aria-label="Назад" onClick={nav.back}><Icon n="back" s={24} w={2.4} /></button>
        <Photo p={p} className="thumb sticker-frame" />
        <div className="col">
          <b className="t-20">{p.name}</b>
          <span className="muted">{people.map((x) => (x.id === 'me' ? 'Вы' : x.name)).join(', ')}</span>
        </div>
      </header>

      <div className="row between end">
        <h1 className="display-l">Когда идём?</h1>
        <Sticker bg="var(--lime)" fg="#1F2A05" rot={2}>Ответили {answered} из {people.length}</Sticker>
      </div>
      <p className="muted l">Отметьте все вечера, когда можете. Выиграет тот, где больше всего голосов.</p>

      <div className="col gap-12">
        {plan.slots.map((s, i) => {
          const mine = s.votes.includes('me')
          return (
            <motion.button key={s.id} className={`slot ${mine ? 'on' : ''}`} aria-pressed={mine} whileTap={{ scale: 0.98 }}
              onClick={() => { b.vote(id, s.id); sound.tap() }}>
              <span className="slot-day" style={{ background: DAY_BG[i % 4], transform: `rotate(${DAY_ROT[i % 4]}deg)` }}>
                <b>{s.day}</b><span>{s.weekday}</span>
              </span>
              <span className="col grow"><b className="t-19">{s.title}</b><span className="muted">{s.time}</span></span>
              <span className="slot-votes">
                <AnimatePresence initial={false}>
                  {s.votes.map((v) => {
                    const u = byId.get(v)
                    return u ? (
                      <motion.span key={v} className="mini-av" style={{ background: u.color }}
                        initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>{u.name[0]}</motion.span>
                    ) : null
                  })}
                </AnimatePresence>
              </span>
              <b className="slot-count">{s.votes.length}</b>
            </motion.button>
          )
        })}
      </div>

      <div className="row gap-10 wrap center-y">
        <span className="muted">Ваш ответ</span>
        {([['go', 'Иду'], ['maybe', 'Иду, если…'], ['no', 'Не смогу']] as const).map(([k, label]) => (
          <button key={k} className={`chip-toggle ${plan.rsvp === k ? 'on-green' : ''}`} onClick={() => b.rsvp(id, k)}>{label}</button>
        ))}
      </div>

      <div className="plan-cta">
        <button className="btn red" onClick={agree}><Icon n="check" s={22} w={2.6} /> Договорились: {best.title.toLowerCase()} · {best.time.split('–')[0]}</button>
        <span className="muted center">Место и время уйдут всем в календарь</span>
      </div>

      <AnimatePresence>
        {done && agreed && (
          <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="match-card" role="dialog" aria-label="Решено"
              initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 18 }}>
              <h2 className="big-sticker">Решено!</h2>
              <Photo p={p} className="result-photo sticker-frame" />
              <p className="t-28">{p.name} · {agreed.title.toLowerCase()}, {agreed.time.split('–')[0]}</p>
              <p className="muted l center">После похода приложите телефон к NFC-метке на входе — в паспорте района появится штамп.</p>
              <div className="row gap-12 w-460">
                <a className="btn red grow" href={icsHref(p.name, p.addr, agreed.day, agreed.time)} download="alfa-match.ics"><Icon n="cal" s={22} /> В календарь</a>
                <button className="btn ghost grow" onClick={() => { setDone(false); nav.back() }}>Готово</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/** Файл события для календаря: число месяца берём из слота, месяц и год — ближайшие к сегодняшнему дню */
function icsHref(title: string, addr: string, day: string, time: string) {
  const now = new Date()
  const d = new Date(now.getFullYear(), now.getMonth(), Number(day))
  if (d < new Date(now.getFullYear(), now.getMonth(), now.getDate())) d.setMonth(d.getMonth() + 1)
  const [from, to] = time.split('–')
  const stamp = (t: string) => {
    const [h, m] = t.split(':')
    return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}T${h.padStart(2, '0')}${m}00`
  }
  const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Alfa Match//RU', 'BEGIN:VEVENT', `UID:${Date.now()}@alfa-match`,
    `DTSTART:${stamp(from)}`, `DTEND:${stamp(to)}`, `SUMMARY:${title}`, `LOCATION:${addr}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
  return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(body)
}
