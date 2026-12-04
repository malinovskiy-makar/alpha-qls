import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, animate, motion, useMotionValue, useTransform, type MotionValue, type PanInfo } from 'motion/react'
import { Photo } from '../components/Photo'
import { Icon } from '../components/Icon'
import { Avatar, AvatarStack } from '../components/Avatar'
import { Sticker } from '../components/Sticker'
import { useBackend } from '../lib/useBackend'
import { useNav } from '../lib/nav'
import { celebrate, sound, spark } from '../lib/feedback'
import { CATEGORY_LABEL, photoCount, type Category, type Place, fromWhere } from '../data/places'
import { NO_FILTERS, QUICK, filtersCount, passes, type Filters, type Who } from '../data/facets'
import type { Match } from '../lib/backend'

const WANT = '60,220,132'
const NOPE = '239,49,36'
const TAGS = ['var(--mint)', 'var(--peach)', 'var(--lilac)']
const TAG_FG = ['#0E2A1A', '#3A2208', '#2A1240']
const TAG_ROT = [-3, 2, -1.5]

export function Feed() {
  const b = useBackend()
  const nav = useNav()
  const [f, setF] = useState<Filters>(NO_FILTERS)
  const [filterOpen, setFilterOpen] = useState(false)
  const [rating, setRating] = useState<Place | null>(null)
  const [match, setMatch] = useState<Match | null>(null)
  const all = b.deck()
  const filtered = f !== NO_FILTERS
  const deck = filtered ? all.filter((p) => passes(p, f)) : all
  const top = deck[0]
  const next = deck[1]

  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const busy = useRef(false)
  const stage = useRef<HTMLDivElement>(null)
  const wantBtn = useRef<HTMLButtonElement>(null)
  // Порог — пятая часть ширины карточки (не меньше 110 px), как в брендбуке
  const T = useMemo(() => Math.max(110, Math.min(window.innerWidth, 1024) * 0.2), [])

  const want = useTransform(x, [0, T], [0, 1], { clamp: true })
  const nope = useTransform(x, [-T, 0], [1, 0], { clamp: true })

  const commit = (dir: 1 | -1, velocity = 0) => {
    if (busy.current || !top) return
    busy.current = true
    const w = stage.current?.offsetWidth ?? 800
    if (dir > 0) { sound.want(); spark(wantBtn.current) } else sound.nope()
    animate(x, dir * w * 1.6, { type: 'spring', bounce: 0, visualDuration: 0.34, velocity: dir * Math.max(Math.abs(velocity), 1400) })
    animate(y, y.get() + 30, { duration: 0.34 })
    const id = top.id
    setTimeout(() => {
      const m = b.react(id, dir > 0 ? 'want' : 'nope')
      x.jump(0)
      y.jump(0)
      busy.current = false
      if (m) { setMatch(m); sound.match(); celebrate() }
    }, 300)
  }

  // Стрелки на клавиатуре — для показа с ноутбука
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (match || filterOpen || rating) return
      if (e.key === 'ArrowRight') commit(1)
      if (e.key === 'ArrowLeft') commit(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const matches = b.matches()
  const matchFriends = [...new Map(matches.flatMap((m) => m.friends).map((x) => [x.id, x])).values()].slice(0, 3)
  const nf = filtersCount(f)

  // «Уже был»: оценка уходит в ленту, карточка улетает вверх
  const visited = (score: number) => {
    if (!rating) return
    const id = rating.id
    setRating(null)
    sound.tap()
    animate(y, -900, { type: 'spring', bounce: 0, visualDuration: 0.4 })
    setTimeout(() => { b.visit(id, score); x.jump(0); y.jump(0); nav.toast(score >= 4 ? 'Спасибо! Покажем больше похожих мест' : 'Спасибо! Похожие места будут попадаться реже') }, 320)
  }

  return (
    <div className="screen feed">
      <GlowLayer amt={want} rgb={WANT} side="right" />
      <GlowLayer amt={nope} rgb={NOPE} side="left" />

      <header className="feed-head">
        <div className="wordmark-wrap">
          <span className="wordmark">alfa <span className="wordmark-tag">match</span></span>
          <span className="caption">в приложении Альфа-Банка</span>
        </div>
        <div className="row gap-12">
          <button className="pill-btn" onClick={() => nav.openLikes('match')} aria-label="Мои мэтчи">
            {matchFriends.length ? <AvatarStack users={matchFriends} size={32} ring="var(--s2)" /> : <span className="pill-ic"><Icon n="heart" s={16} /></span>}
            {matches.length ? `${matches.length} ${plural(matches.length, 'мэтч', 'мэтча', 'мэтчей')}` : 'Мэтчей пока нет'}
          </button>
          <button className={`icon-btn ${nf ? 'on' : ''}`} aria-label="Фильтры" onClick={() => setFilterOpen(true)}>
            <Icon n="filter" s={22} />{nf > 0 && <span className="dot-count">{nf}</span>}
          </button>
        </div>
      </header>

      <div className="quick-row" role="toolbar" aria-label="Быстрый выбор">
        {QUICK.map(([k, label]) => (
          <button key={k} className={`quick ${f.quick === k ? 'on' : ''}`} aria-pressed={f.quick === k}
            onClick={() => { sound.tap(); setF({ ...f, quick: f.quick === k ? null : k }) }}>{label}</button>
        ))}
      </div>

      <div className="stage" ref={stage}>
        {!top ? (
          <div className="empty">
            <Sticker bg="var(--lime)" fg="#1F2A05" size="l" rot={-3}>Всё пролистано</Sticker>
            <p className="muted">{filtered ? 'Под эти условия карточки закончились.' : 'Загляните в лайки: там ваши мэтчи с компанией.'}</p>
            {filtered ? (
              <button className="btn light" onClick={() => setF(NO_FILTERS)}>Сбросить фильтры</button>
            ) : (
              <button className="btn light" onClick={() => Object.entries(b.myReactions()).forEach(([id, r]) => r === 'nope' && b.react(id, null))}>
                <Icon n="reset" s={20} /> Вернуть пропущенные
              </button>
            )}
          </div>
        ) : (
          <>
            {next && <UnderCard key={'u' + next.id} p={next} x={x} T={T} />}
            <SwipeCard key={top.id} p={top} x={x} y={y} T={T} want={want} nope={nope}
              onCommit={commit} onOpen={() => nav.push({ kind: 'place', id: top.id })} />
          </>
        )}
      </div>

      <div className="swipe-actions">
        <button className="side-action" disabled={!top} onClick={() => top && setRating(top)}><span className="icon-btn l"><Icon n="check" s={26} w={2.4} /></span>Уже был</button>
        <RoundAction label="Не моё" amt={nope} rgb={NOPE} disabled={!top} onClick={() => commit(-1)}><Icon n="x" s={36} w={2.6} /></RoundAction>
        <RoundAction label="Хочу" amt={want} rgb={WANT} disabled={!top} onClick={() => commit(1)} btnRef={wantBtn}><Icon n="heart" s={38} /></RoundAction>
        <button className="side-action" disabled={!top} onClick={() => top && nav.push({ kind: 'place', id: top.id })}><span className="icon-btn l"><Icon n="info" s={26} /></span>Подробнее</button>
      </div>

      <AnimatePresence>
        {filterOpen && <FilterSheet f={f} all={all} onChange={setF} onClose={() => setFilterOpen(false)} />}
      </AnimatePresence>

      <AnimatePresence>
        {rating && <RateSheet p={rating} onRate={visited} onClose={() => setRating(null)} />}
      </AnimatePresence>

      <AnimatePresence>
        {match && (
          <MatchOverlay m={match} me={b.me()}
            onPlan={() => { const id = match.place.id; setMatch(null); nav.push({ kind: 'plan', id }) }}
            onClose={() => setMatch(null)} />
        )}
      </AnimatePresence>
    </div>
  )
}

function GlowLayer({ amt, rgb, side }: { amt: MotionValue<number>; rgb: string; side: 'left' | 'right' }) {
  return (
    <motion.div aria-hidden="true" className="glow"
      style={{ opacity: amt, background: `radial-gradient(75% 60% at ${side === 'right' ? '100%' : '0%'} 45%, rgba(${rgb},.55), rgba(${rgb},0) 72%)` }} />
  )
}

function RoundAction({ label, amt, rgb, onClick, children, disabled, btnRef }:
  { label: string; amt: MotionValue<number>; rgb: string; onClick: () => void; children: React.ReactNode; disabled?: boolean; btnRef?: React.Ref<HTMLButtonElement> }) {
  const bg = useTransform(amt, (v) => `rgba(${rgb},${(0.1 + 0.9 * v).toFixed(3)})`)
  const color = useTransform(amt, (v) => (v > 0.5 ? '#FFFFFF' : `rgb(${rgb})`))
  const scale = useTransform(amt, (v) => 1 + 0.12 * v)
  const shadow = useTransform(amt, (v) => `0 0 ${Math.round(50 * v)}px rgba(${rgb},${(0.7 * v).toFixed(2)})`)
  return (
    <motion.button ref={btnRef} className="round-action" aria-label={label} disabled={disabled} onClick={onClick}
      style={{ background: bg, color, scale, boxShadow: shadow, borderColor: `rgba(${rgb},.55)` }}
      whileTap={{ scale: 0.9 }}>
      {children}
    </motion.button>
  )
}

function UnderCard({ p, x, T }: { p: Place; x: MotionValue<number>; T: number }) {
  const scale = useTransform(x, (v) => 0.95 + 0.05 * Math.min(1, Math.abs(v) / T))
  const opacity = useTransform(x, (v) => 0.55 + 0.45 * Math.min(1, Math.abs(v) / T))
  const ty = useTransform(x, (v) => 16 * (1 - Math.min(1, Math.abs(v) / T)))
  return (
    <motion.div className="swipe-card under" aria-hidden="true" style={{ scale, opacity, y: ty }}>
      <Photo p={p} className="card-photo" eager />
      <div className="card-dim" />
    </motion.div>
  )
}

function SwipeCard({ p, x, y, T, want, nope, onCommit, onOpen }: {
  p: Place; x: MotionValue<number>; y: MotionValue<number>; T: number
  want: MotionValue<number>; nope: MotionValue<number>
  onCommit: (dir: 1 | -1, v?: number) => void; onOpen: () => void
}) {
  const ref = useRef<HTMLElement>(null)
  const grab = useRef(1) // за верх карточки — наклон в одну сторону, за низ — в другую
  const dragged = useRef(false) // после перетаскивания отпускание не считается тапом
  const [photo, setPhoto] = useState(0)
  const n = photoCount(p)
  const rotate = useTransform(x, (v) => -1.2 + (v / ((ref.current?.offsetWidth ?? 760) / 2)) * 14 * grab.current)
  const wantStamp = useTransform(x, [20, T * 0.8], [0, 1], { clamp: true })
  const nopeStamp = useTransform(x, [-T * 0.8, -20], [1, 0], { clamp: true })
  const stampScaleW = useTransform(wantStamp, [0, 1], [0.8, 1])
  const stampScaleN = useTransform(nopeStamp, [0, 1], [0.8, 1])
  const shadow = useTransform(x, (v) => {
    const m = Math.min(1, Math.abs(v) / T)
    const rgb = v > 0 ? WANT : NOPE
    return m > 0.01
      ? `0 30px 70px rgba(0,0,0,.5), 0 0 0 ${(4 * m).toFixed(1)}px rgba(${rgb},${m.toFixed(2)}), 0 0 ${Math.round(110 * m)}px rgba(${rgb},${(0.6 * m).toFixed(2)})`
      : '0 30px 70px rgba(0,0,0,.5)'
  })
  const wantTint = useTransform(want, (v) => v * 0.45)
  const nopeTint = useTransform(nope, (v) => v * 0.45)

  const onDragEnd = (_: unknown, info: PanInfo) => {
    const dx = info.offset.x
    const vx = info.velocity.x
    const flick = Math.abs(vx) > 650 && Math.abs(dx) > 32 && Math.sign(vx) === Math.sign(dx)
    if (Math.abs(dx) > T || flick) onCommit(dx > 0 ? 1 : -1, vx)
    else {
      animate(x, 0, { type: 'spring', stiffness: 520, damping: 32, mass: 0.9 })
      animate(y, 0, { type: 'spring', stiffness: 520, damping: 32, mass: 0.9 })
    }
  }

  const tags = [p.tags[0], p.tags[1], p.price].filter(Boolean)
  const badge = p.event ?? (p.partner ? 'Кешбэк Альфы' : p.soon ? 'Скоро закончится' : null)

  return (
    <motion.article ref={ref} className={`swipe-card top ${p.ad ? 'ad' : ''}`} drag dragMomentum={false} dragElastic={1}
      style={{ x, y, rotate, boxShadow: shadow }}
      onPointerDown={(e) => {
        const r = ref.current?.getBoundingClientRect()
        grab.current = r && e.clientY > r.top + r.height / 2 ? -1 : 1
        dragged.current = false
      }}
      onDragStart={() => { dragged.current = true }}
      onDragEnd={onDragEnd}
      onTap={(e) => {
        if (dragged.current) return
        // Края карточки листают фото, середина открывает подробности
        const r = ref.current?.getBoundingClientRect()
        const cx = (e as PointerEvent).clientX
        if (!r || n < 2 || (cx > r.left + r.width * 0.3 && cx < r.right - r.width * 0.3)) return onOpen()
        const right = cx >= r.right - r.width * 0.3
        // по кругу: после последнего фото снова первое, левее первого — последнее
        setPhoto((i) => (right ? (i + 1) % n : (i - 1 + n) % n))
        sound.tap()
      }}
      initial={{ scale: 0.96, opacity: 0.6 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.2 }}>
      <Photo p={p} i={n < 2 ? p.hero : ((p.hero - 1 + photo) % n) + 1} className="card-photo" eager />
      <div className="shade-top" /><div className="shade-bot" />
      <motion.div className="card-tint" style={{ opacity: wantTint, background: `rgb(${WANT})` }} />
      <motion.div className="card-tint" style={{ opacity: nopeTint, background: `rgb(${NOPE})` }} />

      {n > 1 && (
        <div className="photo-bars" aria-hidden="true">
          {Array.from({ length: n }, (_, i) => <i key={i} className={i === photo ? 'on' : ''} />)}
        </div>
      )}
      <div className="card-chips">
        <Sticker bg="var(--sky)" fg="#0B1F35" rot={-2}>{p.type}</Sticker>
        {badge && <span className="chip-dark">{badge}</span>}
        {p.ad && <span className="ad-label">Реклама</span>}
      </div>

      <motion.div className="stamp want" style={{ opacity: wantStamp, scale: stampScaleW, rotate: -12 }} aria-hidden="true">ХОЧУ</motion.div>
      <motion.div className="stamp nope" style={{ opacity: nopeStamp, scale: stampScaleN, rotate: 12 }} aria-hidden="true">НЕ МОЁ</motion.div>

      <div className="card-body">
        <h2 className="card-title">{p.name}</h2>
        <p className="card-addr"><Icon n="pin" s={18} />{p.metro ? `м. ${p.metro}, ` : ''}{p.dist} {fromWhere()}</p>
        <div className="card-tags">
          {tags.map((t, i) => <Sticker key={t + i} bg={TAGS[i]} fg={TAG_FG[i]} rot={TAG_ROT[i]}>{t}</Sticker>)}
        </div>
        {p.ad && <span className="ad-owner">Реклама. Рекламодатель: {p.ad}</span>}
      </div>
    </motion.article>
  )
}

const BUDGETS: [Filters['budget'], string][] = [[0, 'Любой'], [1000, 'До 1 000 ₽'], [3000, 'До 3 000 ₽'], [5000, 'До 5 000 ₽']]
const WHO: [Who | null, string][] = [[null, 'Неважно'], ['solo', 'Одному'], ['date', 'Вдвоём'], ['group', 'Компанией']]
const WHEN: [Filters['when'], string][] = [[null, 'Любой день'], ['today', 'Сегодня'], ['weekend', 'В выходные']]
const NEAR: [Filters['near'], string][] = [[0, 'Вся Москва'], [1, 'До 1 км'], [3, 'До 3 км']]

function Seg<T>({ title, opts, val, set }: { title: string; opts: [T, string][]; val: T; set: (v: T) => void }) {
  return (
    <div className="filter-group">
      <span className="caps muted">{title}</span>
      <div className="seg">
        {opts.map(([k, label]) => (
          <button key={label} className={`seg-item ${val === k ? 'on' : ''}`} aria-pressed={val === k} onClick={() => set(k)}>{label}</button>
        ))}
      </div>
    </div>
  )
}

export function FilterSheet({ f, all, onChange, onClose }: { f: Filters; all: Place[]; onChange: (f: Filters) => void; onClose: () => void }) {
  const cats = (Object.keys(CATEGORY_LABEL) as Category[]).filter((k) => all.some((p) => p.category === k))
  const shown = all.filter((p) => passes(p, f)).length
  const set = (patch: Partial<Filters>) => onChange({ ...f, ...patch })
  return (
    <motion.div className="sheet-backdrop" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.section className="sheet filters" role="dialog" aria-label="Фильтры" onClick={(e) => e.stopPropagation()}
        initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', bounce: 0.1, visualDuration: 0.35 }}>
        <i className="sheet-handle" aria-hidden="true" />
        <div className="row between">
          <h2 className="h2">Фильтры</h2>
          {filtersCount(f) > 0 && <button className="link-btn" onClick={() => onChange({ ...NO_FILTERS, quick: f.quick })}>Сбросить</button>}
        </div>
        <Seg title="Бюджет на человека" opts={BUDGETS} val={f.budget} set={(budget) => set({ budget })} />
        <Seg title="С кем" opts={WHO} val={f.who} set={(who) => set({ who })} />
        <Seg title="Когда" opts={WHEN} val={f.when} set={(when) => set({ when })} />
        <Seg title={`Расстояние ${fromWhere()}`} opts={NEAR} val={f.near} set={(near) => set({ near })} />
        <div className="filter-group">
          <span className="caps muted">Что ищем</span>
          <div className="chips-wrap">
            {cats.map((k) => {
              const on = f.cats.includes(k)
              return (
                <button key={k} className={`chip-toggle ${on ? 'on' : ''}`} aria-pressed={on}
                  onClick={() => set({ cats: on ? f.cats.filter((c) => c !== k) : [...f.cats, k] })}>{CATEGORY_LABEL[k]}</button>
              )
            })}
          </div>
        </div>
        <div className="filter-switches">
          <label className="setting"><span className="grow">Можно с детьми</span>
            <input type="checkbox" role="switch" className="switch" checked={f.kids} onChange={(e) => set({ kids: e.target.checked })} /></label>
          <label className="setting"><span className="grow">Кешбэк и штамп от Альфы</span>
            <input type="checkbox" role="switch" className="switch" checked={f.cashback} onChange={(e) => set({ cashback: e.target.checked })} /></label>
        </div>
        <button className="btn red" disabled={!shown} onClick={onClose}>{shown ? `Показать ${shown} ${plural(shown, 'место', 'места', 'мест')}` : 'Ничего не нашлось'}</button>
      </motion.section>
    </motion.div>
  )
}

const RATES: [number, string][] = [[1, 'Не понравилось'], [2, 'Так себе'], [3, 'Нормально'], [4, 'Хорошо'], [5, 'Восторг']]

function RateSheet({ p, onRate, onClose }: { p: Place; onRate: (n: number) => void; onClose: () => void }) {
  const [hover, setHover] = useState(0)
  return (
    <motion.div className="sheet-backdrop" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.section className="sheet" role="dialog" aria-label="Оценка места" onClick={(e) => e.stopPropagation()}
        initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', bounce: 0.1, visualDuration: 0.35 }}>
        <i className="sheet-handle" aria-hidden="true" />
        <div className="row gap-16 center-y">
          <Photo p={p} className="thumb l sticker-frame" />
          <div className="col gap-6">
            <h2 className="h2">Как вам «{p.name}»?</h2>
            <span className="muted">Оценка останется у вас и подстроит ленту</span>
          </div>
        </div>
        <div className="rate-row" onMouseLeave={() => setHover(0)}>
          {RATES.map(([n, label]) => (
            <motion.button key={n} className={`rate ${n <= hover ? 'lit' : ''}`} whileTap={{ scale: 0.9 }}
              onMouseEnter={() => setHover(n)} onFocus={() => setHover(n)} onClick={() => onRate(n)}>
              <b>{n}</b><span>{label}</span>
            </motion.button>
          ))}
        </div>
      </motion.section>
    </motion.div>
  )
}

function MatchOverlay({ m, me, onPlan, onClose }: { m: Match; me: { name: string; color: string }; onPlan: () => void; onClose: () => void }) {
  const names = m.friends.map((f) => f.name)
  const who = names.length === 1 ? names[0] : names.slice(0, -1).join(', ') + ' и ' + names[names.length - 1]
  return (
    <motion.div className="overlay match" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div className="match-card" role="dialog" aria-label="Это мэтч"
        initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 380, damping: 18 }}>
        <span className="caps muted">Совпадение в компании</span>
        <h2 className="match-title">Это мэтч!</h2>
        <div className="match-row">
          <span className="ring" aria-hidden="true" />
          <Avatar u={me} size={100} ring="var(--bg)" />
          <Photo p={m.place} className="match-photo" eager />
          <AvatarStack users={m.friends} size={100} ring="var(--bg)" />
        </div>
        <p className="match-line">Вы и {who} хотите в «{m.place.name}». Осталось выбрать время.</p>
        <div className="col gap-12 w-420">
          <button className="btn red" onClick={onPlan}><Icon n="cal" s={22} /> Выбрать время</button>
          <button className="btn ghost" onClick={onClose}>Свайпать дальше</button>
        </div>
      </motion.div>
    </motion.div>
  )
}

export function plural(n: number, one: string, few: string, many: string) {
  const m10 = n % 10, m100 = n % 100
  if (m10 === 1 && m100 !== 11) return one
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few
  return many
}
