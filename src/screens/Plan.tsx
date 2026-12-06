import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { Photo } from '../components/Photo'
import { Icon } from '../components/Icon'
import { Avatar } from '../components/Avatar'
import { Sticker } from '../components/Sticker'
import { useBackend } from '../lib/useBackend'
import { useNav } from '../lib/nav'
import { isNative } from '../lib/platform'
import { celebrate, sound } from '../lib/feedback'
import { fromWhere, placeById, routeUrl } from '../data/places'
import type { Rsvp } from '../lib/backend'

const DAY_BG = ['var(--pink)', 'var(--mint)', 'var(--sky)', 'var(--lilac)', 'var(--peach)', 'var(--lime)']
const DAY_ROT = [-3, 2, -2, 3, -1, 2]
const RSVP_LABEL: Record<Rsvp, string> = { go: 'Иду', maybe: 'Под вопросом', no: 'Не сможет' }
const PARTS = [['morning', 'Утро'], ['day', 'День'], ['evening', 'Вечер']] as const
const WD = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб']

// «Когда идём?» после мэтча: голосуем за время, отвечаем «Иду / Иду, если / Не смогу». Даты считаются от сегодняшнего дня.
export function Plan({ id }: { id: string }) {
  const b = useBackend()
  const nav = useNav()
  const p = placeById(id)
  const [done, setDone] = useState(false)
  const [inCal, setInCal] = useState(false)
  const [sheet, setSheet] = useState<null | 'cond' | 'slot'>(null)
  if (!p) return null
  const plan = b.plan(id)
  const friends = b.planFriends(id)
  const me = b.me()
  const people = [me, ...friends]
  const byId = new Map(people.map((x) => [x.id, x]))
  const best = [...plan.slots].sort((a, c) => c.votes.length - a.votes.length)[0]
  const answered = new Set(plan.slots.flatMap((s) => s.votes)).size + (plan.rsvp === 'no' ? 1 : 0)
  const agreed = plan.slots.find((s) => s.id === plan.agreed)
  const going = plan.friends.filter((f) => f.rsvp !== 'no').length + (plan.rsvp && plan.rsvp !== 'no' ? 1 : 0)

  const agree = () => {
    b.agree(id, best.id)
    sound.match()
    celebrate(0.5, 0.35)
    setDone(true)
  }
  const answer = (r: Rsvp) => {
    sound.tap()
    if (r === 'maybe') return setSheet('cond')
    b.rsvp(id, r)
    if (r === 'no') nav.toast('Друзья увидят, что вы не сможете. Можно предложить другое время')
  }
  const myStatus = plan.rsvp === 'maybe' && plan.cond ? `Иду, ${plan.cond}` : plan.rsvp ? (plan.rsvp === 'no' ? 'Не смогу' : 'Иду') : 'Ещё не ответили'

  return (
    <div className="screen scroll pad plan">
      <header className="row gap-16">
        <button className="icon-btn" aria-label="Назад" onClick={nav.back}><Icon n="back" s={24} w={2.4} /></button>
        <Photo p={p} className="thumb sticker-frame" />
        <div className="col">
          <b className="t-20">{p.name}</b>
          <span className="muted">{p.type}, {p.dist} {fromWhere()}</span>
        </div>
      </header>

      <div className="row between end">
        <h1 className="display-l">Когда идём?</h1>
        <Sticker bg="var(--lime)" fg="#1F2A05" rot={2}>Ответили {answered} из {people.length}</Sticker>
      </div>

      <div className="who-goes">
        {people.map((u) => {
          const st = u.id === 'me' ? { rsvp: plan.rsvp, cond: plan.cond } : plan.friends.find((f) => f.id === u.id)
          const r = st?.rsvp ?? null
          return (
            <div key={u.id} className={`goer ${r ?? 'none'}`}>
              <span className="goer-av"><Avatar u={u} size={56} ring="var(--s1)" />{r && <i className="goer-mark"><Icon n={r === 'no' ? 'x' : r === 'go' ? 'check' : 'clock'} s={14} w={3} /></i>}</span>
              <b>{u.id === 'me' ? 'Вы' : u.name}</b>
              <span>{u.id === 'me' ? myStatus : r === 'maybe' && st?.cond ? `Иду, ${st.cond}` : r ? RSVP_LABEL[r] : 'Думает'}</span>
            </div>
          )
        })}
      </div>

      <div className="col gap-12">
        {plan.slots.map((s, i) => {
          const mine = s.votes.includes('me')
          const top = s.id === best.id && s.votes.length > 1
          return (
            <motion.button key={s.id} layout className={`slot ${mine ? 'on' : ''}`} aria-pressed={mine} whileTap={{ scale: 0.98 }}
              disabled={plan.rsvp === 'no'} onClick={() => { b.vote(id, s.id); sound.tap() }}>
              <span className="slot-day" style={{ background: DAY_BG[i % 6], transform: `rotate(${DAY_ROT[i % 6]}deg)` }}>
                <b>{s.day}</b><span>{s.weekday}</span>
              </span>
              <span className="col grow"><b className="t-19">{s.title}</b><span className="muted">{s.time}{top ? ', пока лидирует' : ''}</span></span>
              <span className="slot-votes">
                <AnimatePresence initial={false}>
                  {s.votes.map((v) => {
                    const u = byId.get(v)
                    return u ? (
                      <motion.span key={v} className="mini-av" style={{ background: u.color }}
                        initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>{v === 'me' ? 'Я' : u.name[0]}</motion.span>
                    ) : null
                  })}
                </AnimatePresence>
              </span>
              <b className="slot-count">{s.votes.length}</b>
            </motion.button>
          )
        })}
        <button className="slot add" onClick={() => setSheet('slot')}>
          <span className="slot-day plus"><Icon n="plus" s={24} w={2.6} /></span>
          <span className="col grow left"><b className="t-19">Предложить своё время</b><span className="muted">Если ничего не подходит</span></span>
        </button>
      </div>

      <div className="rsvp">
        {([['go', 'Иду', 'check'], ['maybe', 'Иду, если…', 'clock'], ['no', 'Не смогу', 'x']] as const).map(([k, label, ic]) => (
          <button key={k} className={`rsvp-btn ${k} ${plan.rsvp === k ? 'on' : ''}`} aria-pressed={plan.rsvp === k} onClick={() => answer(k)}>
            <Icon n={ic} s={20} w={2.6} />{label}
          </button>
        ))}
      </div>

      <div className="plan-cta">
        <button className="btn red" onClick={agree} disabled={plan.rsvp === 'no'}><Icon n="check" s={22} w={2.6} /> Договорились: {best.title.toLowerCase()}, {best.time.split('–')[0]}</button>
        <span className="muted center">{going} из {people.length} идут. Место и время сохранятся в календаре</span>
      </div>

      <AnimatePresence>
        {sheet === 'cond' && (
          <CondSheet friends={friends.map((f) => f.name)} onPick={(c) => { b.rsvp(id, 'maybe', c); setSheet(null) }} onClose={() => setSheet(null)} />
        )}
        {sheet === 'slot' && (
          <SlotSheet onPick={(d, part) => { b.addSlot(id, d, part); sound.tap(); setSheet(null); nav.toast('Новое время добавлено. Друзья смогут за него проголосовать') }} onClose={() => setSheet(null)} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {done && agreed && (
          <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="match-card" role="dialog" aria-label="Решено"
              initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 18 }}>
              <h2 className="big-sticker">Решено!</h2>
              <Photo p={p} className="result-photo sticker-frame" />
              <p className="t-28">{p.name}, {agreed.title.toLowerCase()}, {agreed.time.split('–')[0]}</p>
              <p className="muted l center">После похода приложите телефон к NFC-метке на входе, и в паспорте района появится штамп.</p>
              <div className="grid-2 w-460">
                <button className={`btn ${inCal ? 'want-on' : 'red'}`} onClick={() => {
                  // В приложении на iPad файл .ics открыть нельзя: показываем, что событие записано. В браузере ещё и скачиваем его
                  if (!inCal && !isNative()) { const a = document.createElement('a'); a.href = icsHref(p.name, p.addr, agreed.day, agreed.time); a.download = 'alfa-match.ics'; a.click() }
                  setInCal(true); nav.toast(`В календаре: ${agreed.title.toLowerCase()}, ${agreed.time.split('–')[0]}, напомним за 2 часа`)
                }}><Icon n={inCal ? 'check' : 'cal'} s={22} w={inCal ? 2.6 : 2} /> {inCal ? 'В календаре' : 'В календарь'}</button>
                <a className="btn light" href={routeUrl(p)} target="_blank" rel="noreferrer"><Icon n="route" s={22} /> Маршрут</a>
                {p.event || p.category === 'show' ? (
                  <button className="btn ghost" onClick={() => nav.toast('Билеты откроются в Альфа-Афише')}><Icon n="ticket" s={22} /> Билеты</button>
                ) : (
                  <button className="btn ghost" onClick={() => nav.toast('Заявка на бронь ушла в заведение')}><Icon n="ticket" s={22} /> Бронь стола</button>
                )}
                <button className="btn ghost" onClick={() => { setDone(false); nav.back() }}>Готово</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function CondSheet({ friends, onPick, onClose }: { friends: string[]; onPick: (c: string) => void; onClose: () => void }) {
  const [text, setText] = useState('')
  const opts = ['если успею с работы', 'если будет столик', 'если недорого', ...friends.slice(0, 2).map((n) => `если пойдёт ${n}`), 'если не будет дождя']
  return (
    <motion.div className="sheet-backdrop" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.section className="sheet" role="dialog" aria-label="Иду, если" onClick={(e) => e.stopPropagation()}
        initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', bounce: 0.1, visualDuration: 0.35 }}>
        <i className="sheet-handle" aria-hidden="true" />
        <h2 className="h2">Иду, если…</h2>
        <div className="chips-wrap">
          {opts.map((o) => <button key={o} className="chip-toggle" onClick={() => onPick(o)}>{o}</button>)}
        </div>
        <form className="row gap-10" onSubmit={(e) => { e.preventDefault(); if (text.trim()) onPick('если ' + text.trim().replace(/^если\s+/i, '')) }}>
          <input className="text-input grow" placeholder="Своё условие" value={text} onChange={(e) => setText(e.target.value)} maxLength={40} />
          <button className="btn light s" disabled={!text.trim()}>Готово</button>
        </form>
      </motion.section>
    </motion.div>
  )
}

function SlotSheet({ onPick, onClose }: { onPick: (d: number, part: 'morning' | 'day' | 'evening') => void; onClose: () => void }) {
  const [d, setD] = useState(4)
  const [part, setPart] = useState<'morning' | 'day' | 'evening'>('evening')
  const now = new Date()
  const days = Array.from({ length: 10 }, (_, i) => { const x = new Date(now); x.setDate(now.getDate() + i); return x })
  return (
    <motion.div className="sheet-backdrop" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.section className="sheet" role="dialog" aria-label="Своё время" onClick={(e) => e.stopPropagation()}
        initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', bounce: 0.1, visualDuration: 0.35 }}>
        <i className="sheet-handle" aria-hidden="true" />
        <h2 className="h2">Своё время</h2>
        <div className="day-row">
          {days.map((x, i) => (
            <button key={i} className={`day-pick ${d === i ? 'on' : ''}`} onClick={() => setD(i)}>
              <span>{i === 0 ? 'сег' : i === 1 ? 'завт' : WD[x.getDay()]}</span><b>{x.getDate()}</b>
            </button>
          ))}
        </div>
        <div className="seg">
          {PARTS.map(([k, label]) => <button key={k} className={`seg-item ${part === k ? 'on' : ''}`} onClick={() => setPart(k)}>{label}</button>)}
        </div>
        <button className="btn red" onClick={() => onPick(d, part)}>Предложить</button>
      </motion.section>
    </motion.div>
  )
}

/** Файл события для календаря: число месяца берём из слота, месяц и год ближайшие к сегодняшнему дню */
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
    `DTSTART:${stamp(from)}`, `DTEND:${stamp(to)}`, `SUMMARY:${title}`, `LOCATION:${addr}, Москва`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
  return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(body)
}
