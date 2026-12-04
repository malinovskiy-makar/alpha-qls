import { useEffect, useMemo, useRef, useState } from 'react'
import { animate, motion, useMotionValue, useTransform, type PanInfo } from 'motion/react'
import { Icon, type IconName } from '../components/Icon'
import { Photo } from '../components/Photo'
import { Avatar, AvatarStack } from '../components/Avatar'
import { Sticker } from '../components/Sticker'
import { useBackend } from '../lib/useBackend'
import { useNav } from '../lib/nav'
import { clearConfetti, celebrate, sound } from '../lib/feedback'
import { CATEGORY_LABEL, type Category, type Place, fromWhere } from '../data/places'
import type { GroupPick, GroupTest } from '../lib/backend'
import { plural } from './Feed'

// «Выбрать вместе» по решению из дека (с. 11): организатор создаёт событие и зовёт друзей,
// каждый проходит короткий тест и свайпает одни и те же 20 карточек, побеждает больше всего «да».
// Ничья решается вкусом компании. Итог виден, когда ответят все или выйдет срок.

type Way = 'qr' | 'phone' | 'link'
type Step = 'start' | 'test' | 'swipe' | 'wait' | 'result'
const WAYS: [Way, IconName, string, string][] = [
  ['qr', 'qr', 'У каждого свой телефон', 'Покажу QR-код, свайпаем одновременно'],
  ['phone', 'phone', 'Один телефон на всех', 'Передаём по кругу, можно без аккаунтов'],
  ['link', 'link', 'По ссылке, каждый сам', 'Сейчас или позже, в Telegram, MAX или СМС'],
]
const WHEN = ['Сегодня вечером', 'В пятницу вечером', 'На выходных']
const BUDGET: [number, string][] = [[1000, 'До 1 000 ₽'], [3000, 'До 3 000 ₽'], [5000, 'До 5 000 ₽'], [0, 'Неважно']]
const NEAR: [number, string][] = [[1, 'Рядом, до 1 км'], [3, 'До 3 км'], [0, 'Вся Москва']]

export function GroupStart({ id }: { id: string }) {
  const b = useBackend()
  const nav = useNav()
  const c = b.companies().find((x) => x.id === id)
  const [step, setStep] = useState<Step>('start')
  const [way, setWay] = useState<Way>('qr')
  const [when, setWhen] = useState(1)
  const [test, setTest] = useState<GroupTest>({ budget: 3000, near: 0, no: [] })
  const [yes, setYes] = useState<string[]>([])
  const deck = useMemo(() => (step === 'start' || step === 'test' ? [] : b.groupDeck(id, test)), [b, id, test, step === 'start' || step === 'test'])
  if (!c) return null
  const members = c.members.map((m) => b.friend(m)!)
  const title = WHEN[when]

  return (
    <div className="screen scroll pad has-cta group">
      <header className="row gap-16 center-y">
        <button className="icon-btn" aria-label="Назад" onClick={() => (step === 'start' || step === 'result' ? nav.back() : setStep(step === 'test' ? 'start' : step === 'swipe' ? 'test' : 'swipe'))}><Icon n="back" s={24} w={2.4} /></button>
        <div className="steps" aria-label="Шаги">
          {(['start', 'test', 'swipe', 'wait', 'result'] as Step[]).map((s, i, all) => <i key={s} className={all.indexOf(step) >= i ? 'on' : ''} />)}
        </div>
      </header>

      {step === 'start' && (
        <>
          <h1 className="display-l">Куда пойдём всей компанией?</h1>
          <div className="who-card">
            <span className="caps">С кем</span>
            <b className="t-21 grow">{c.name}, {members.length + 1} {plural(members.length + 1, 'человек', 'человека', 'человек')}</b>
            <AvatarStack users={members.slice(0, 4)} size={38} ring="var(--mint)" />
          </div>
          <div className="col gap-12">
            <span className="caps muted">Когда</span>
            <div className="row gap-10 wrap">
              {WHEN.map((w, i) => <button key={w} className={`chip-toggle ${when === i ? 'on' : ''}`} onClick={() => setWhen(i)}>{w}</button>)}
            </div>
          </div>
          <div className="col gap-12">
            <span className="caps muted">Как выбираем</span>
            {WAYS.map(([k, ic, t, s]) => (
              <button key={k} className={`way ${way === k ? 'on' : ''}`} aria-pressed={way === k} onClick={() => setWay(k)}>
                <span className="way-ic"><Icon n={ic} s={24} /></span>
                <span className="col grow left"><b className="t-18">{t}</b><span className="muted">{s}</span></span>
                <span className="radio">{way === k && <Icon n="check" s={18} w={3} />}</span>
              </button>
            ))}
          </div>
          <div className="cta-bottom">
            <button className="btn red" onClick={() => { sound.tap(); setStep('test'); nav.toast(way === 'link' ? 'Ссылка ушла в чат компании' : way === 'qr' ? 'QR-код показан, друзья подключаются' : 'Передавайте телефон по кругу') }}>
              <Icon n="friends" s={22} /> Создать «{title}» и позвать
            </button>
          </div>
        </>
      )}

      {step === 'test' && (
        <>
          <h1 className="display-l">Три вопроса перед свайпами</h1>
          <Choice title="Бюджет на человека" opts={BUDGET} val={test.budget} set={(budget) => setTest({ ...test, budget })} />
          <Choice title="Насколько далеко готовы ехать" opts={NEAR} val={test.near} set={(near) => setTest({ ...test, near })} />
          <div className="col gap-12">
            <span className="caps muted">Точно нет</span>
            <div className="chips-wrap">
              {(Object.keys(CATEGORY_LABEL) as Category[]).map((k) => {
                const on = test.no.includes(k)
                return <button key={k} className={`chip-toggle ${on ? 'on-red' : ''}`} aria-pressed={on} onClick={() => setTest({ ...test, no: on ? test.no.filter((x) => x !== k) : [...test.no, k] })}>{CATEGORY_LABEL[k]}</button>
              })}
            </div>
          </div>
          <div className="cta-bottom">
            <button className="btn red" onClick={() => { sound.tap(); setYes([]); setStep('swipe') }}>К карточкам</button>
          </div>
        </>
      )}

      {step === 'swipe' && deck.length > 0 && (
        <GroupDeck deck={deck} onDone={(y) => { setYes(y); setStep('wait') }} />
      )}

      {step === 'wait' && <Waiting members={members} onDone={() => setStep('result')} />}

      {step === 'result' && <Result picks={b.groupResult(id, deck.map((p) => p.id), yes)} title={title} members={c.members} />}
    </div>
  )
}

function Choice({ title, opts, val, set }: { title: string; opts: [number, string][]; val: number; set: (v: number) => void }) {
  return (
    <div className="col gap-12">
      <span className="caps muted">{title}</span>
      <div className="seg">{opts.map(([k, l]) => <button key={l} className={`seg-item ${val === k ? 'on' : ''}`} onClick={() => set(k)}>{l}</button>)}</div>
    </div>
  )
}

/** Общая колода на 20 карточек: свайп или кнопки, без мэтчей по пути, итог в конце */
function GroupDeck({ deck, onDone }: { deck: Place[]; onDone: (yes: string[]) => void }) {
  const [i, setI] = useState(0)
  const yes = useRef<string[]>([])
  const x = useMotionValue(0)
  const rotate = useTransform(x, [-300, 300], [-12, 12])
  const wantOp = useTransform(x, [20, 140], [0, 1])
  const nopeOp = useTransform(x, [-140, -20], [1, 0])
  const p = deck[i]
  const go = (dir: 1 | -1) => {
    if (!p) return
    if (dir > 0) { yes.current.push(p.id); sound.want() } else sound.nope()
    animate(x, dir * 900, { duration: 0.28 })
    setTimeout(() => {
      x.jump(0)
      if (i + 1 >= deck.length) onDone(yes.current)
      else setI(i + 1)
    }, 260)
  }
  const end = (_: unknown, info: PanInfo) => {
    if (Math.abs(info.offset.x) > 130 || Math.abs(info.velocity.x) > 650) go(info.offset.x > 0 ? 1 : -1)
    else animate(x, 0, { type: 'spring', stiffness: 520, damping: 32 })
  }
  if (!p) return null
  return (
    <div className="gdeck">
      <div className="row between center-y">
        <h1 className="h1">{i + 1} из {deck.length}</h1>
        <span className="muted">Ответы друзей скрыты до итога</span>
      </div>
      <div className="gstage">
        {deck[i + 1] && <div className="gcard under"><Photo p={deck[i + 1]} className="cover" eager /></div>}
        <motion.div key={p.id} className="gcard" drag="x" dragMomentum={false} onDragEnd={end} style={{ x, rotate }}
          initial={{ scale: 0.95, opacity: 0.5 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.18 }}>
          <Photo p={p} className="cover" eager />
          <div className="shade-bot" />
          <motion.div className="stamp want" style={{ opacity: wantOp, rotate: -12 }}>ДА</motion.div>
          <motion.div className="stamp nope" style={{ opacity: nopeOp, rotate: 12 }}>НЕТ</motion.div>
          <div className="gcard-body">
            <Sticker bg="var(--sky)" fg="#0B1F35" rot={-2} size="s">{p.type}</Sticker>
            <b className="gcard-name">{p.name}</b>
            <span>{p.price || 'Чек уточняйте'}, {p.dist} {fromWhere()}</span>
          </div>
        </motion.div>
      </div>
      <div className="row gap-24" style={{ justifyContent: 'center' }}>
        <button className="round-action g nope" aria-label="Нет" onClick={() => go(-1)}><Icon n="x" s={34} w={2.6} /></button>
        <button className="round-action g want" aria-label="Да" onClick={() => go(1)}><Icon n="heart" s={36} /></button>
      </div>
    </div>
  )
}

/** Ожидание: видно, кто уже ответил. В демо друзья отвечают за несколько секунд. */
function Waiting({ members, onDone }: { members: { id: string; name: string; color: string }[]; onDone: () => void }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (n >= members.length) { const t = setTimeout(onDone, 900); return () => clearTimeout(t) }
    const t = setTimeout(() => { setN(n + 1); sound.tap() }, 650 + (n % 3) * 250)
    return () => clearTimeout(t)
  }, [n, members.length, onDone])
  return (
    <div className="col gap-24 wait">
      <h1 className="display-l">Ждём остальных</h1>
      <p className="muted l">Итог откроется, когда ответят все. Если кто-то молчит, через 2 часа покажем итог без него.</p>
      <div className="wait-grid">
        <div className="waiter done"><Avatar u={{ name: 'Я', color: '#F2F3F5' }} size={72} ring="var(--s1)" /><b>Вы</b><span>Готово</span></div>
        {members.map((m, i) => (
          <motion.div key={m.id} className={`waiter ${i < n ? 'done' : ''}`} animate={i < n ? { scale: [1, 1.08, 1] } : {}}>
            <Avatar u={m} size={72} ring="var(--s1)" />
            <b>{m.name}</b>
            <span>{i < n ? 'Готово' : 'Свайпает…'}</span>
          </motion.div>
        ))}
      </div>
      <div className="progress"><motion.i animate={{ width: `${((n + 1) / (members.length + 1)) * 100}%` }} /></div>
    </div>
  )
}

function Result({ picks, title, members }: { picks: GroupPick[]; title: string; members: string[] }) {
  const nav = useNav()
  const b = useBackend()
  useEffect(() => { sound.match(); celebrate(0.5, 0.3) }, [])
  if (!picks.length) return <p className="muted l">Под эти условия не нашлось мест. Попробуйте смягчить тест.</p>
  const [best, ...rest] = picks
  const tie = rest.filter((r) => r.yes === best.yes)
  const users = best.who.map((w) => (w === 'me' ? { id: 'me', name: 'Я', color: '#F2F3F5' } : b.friend(w)!)).filter(Boolean)
  return (
    <>
      <h1 className="big-sticker left">Решено!</h1>
      <button className="result-hero sticker-frame" onClick={() => nav.push({ kind: 'place', id: best.place.id })}>
        <Photo p={best.place} className="cover" />
        <div className="shade-bot" />
        <div className="result-text">
          <b className="display-m">{best.place.name}</b>
          <span className="t-20">{title}, {best.place.type.toLowerCase()}</span>
        </div>
      </button>
      <div className="row gap-14 center-y">
        <AvatarStack users={users} size={44} ring="var(--bg)" />
        <b className="t-20">{best.yes} из {best.total} сказали «да»</b>
      </div>
      <p className="muted l">
        {tie.length
          ? `С «${tie[0].place.name}» голосов поровну, но «${best.place.name}» ${best.why || 'ближе к вкусам всей компании'}.`
          : 'Больше всего «да» в компании.'}
      </p>
      {rest.length > 0 && (
        <div className="col gap-10">
          <span className="caps muted">Запасные варианты</span>
          <div className="col gap-8">
            {rest.map((r) => (
              <button key={r.place.id} className="backup" onClick={() => nav.push({ kind: 'place', id: r.place.id })}>
                <Photo p={r.place} className="thumb" />
                <b className="grow left">{r.place.name}</b>
                <span className="muted">{r.yes} из {r.total}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="cta-bottom grid-2">
        <button className="btn red" onClick={() => { clearConfetti(); b.planWith(best.place.id, members); nav.push({ kind: 'plan', id: best.place.id }) }}><Icon n="cal" s={22} /> Выбрать время</button>
        <button className="btn light" onClick={() => nav.setTab('feed')}>Готово</button>
      </div>
    </>
  )
}

// Старый маршрут итога оставлен для совместимости: открывает тот же сценарий
export function GroupResult({ id }: { id: string }) {
  return <GroupStart id={id} />
}
