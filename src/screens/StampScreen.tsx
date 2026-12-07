import { useEffect, useRef, useState } from 'react'
import { animate, motion, useMotionValue, useTransform } from 'motion/react'
import { StampMark, stampDate } from '../components/StampMark'
import { XpBar } from '../components/Pass'
import { useBackend } from '../lib/useBackend'
import { placeById } from '../data/places'
import { activeDistricts, districtOf } from '../data/districts'
import { TASKS, levelOf } from '../data/pass'
import { celebrate, sound } from '../lib/feedback'
import type { StampHow, StampResult } from '../lib/backend'
import { plural } from './Feed'

const EDGE = 16 // слоёв ребра медали: чем больше, тем ровнее торец при повороте

// «Штамп получен»: открывается по ссылке из NFC-метки (?stamp=<id>) или кнопкой на странице места.
// Медаль падает сверху с вращением, ловит свет и дальше покачивается; её можно крутить пальцем.
export function StampScreen({ id, how, onClose, onPassport }: { id: string; how: StampHow; onClose: () => void; onPassport: () => void }) {
  const b = useBackend()
  const p = placeById(id)
  const [res, setRes] = useState<StampResult | null>(null)
  const once = useRef(false)
  const ry = useMotionValue(-900)
  const rx = useMotionValue(14)
  const y = useMotionValue(-520)
  const shine = useTransform(ry, (v) => `${50 + Math.sin((v * Math.PI) / 180) * 60}%`)
  const glow = useTransform(ry, (v) => 0.35 + Math.abs(Math.cos((v * Math.PI) / 180)) * 0.4)
  const [landed, setLanded] = useState(false)
  const drag = useRef<{ x: number; y: number; ry: number; rx: number } | null>(null)
  const idle = useRef<{ stop: () => void } | null>(null)

  const wobble = () => {
    idle.current?.stop()
    const a = animate(ry, [ry.get(), 16, -16, 0], { duration: 6, ease: 'easeInOut', repeat: Infinity, repeatType: 'mirror' })
    const c = animate(rx, [rx.get(), 8, -4, 6], { duration: 4.5, ease: 'easeInOut', repeat: Infinity, repeatType: 'mirror' })
    idle.current = { stop: () => { a.stop(); c.stop() } }
  }

  // Штамп ставим один раз при открытии (в StrictMode эффект вызывается дважды)
  useEffect(() => {
    if (once.current || !p) return
    once.current = true
    setRes(b.addStamp(id, how))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!res) return
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) { ry.set(0); rx.set(0); y.set(0); setLanded(true); return }
    animate(y, 0, { type: 'spring', stiffness: 120, damping: 13, mass: 1.1 })
    animate(rx, 0, { duration: 1.6, ease: [0.2, 0.7, 0.2, 1] })
    animate(ry, 0, { duration: 1.9, ease: [0.16, 0.8, 0.24, 1] }).then(() => wobble())
    const t0 = setTimeout(() => sound.stamp(), 380)
    const t = setTimeout(() => { setLanded(true); if (res.fresh) celebrate(0.5, 0.36) }, 900)
    return () => { clearTimeout(t0); clearTimeout(t); idle.current?.stop() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [res])

  if (p && !res) return <div className="stamp-screen" />
  if (!p || !res) {
    return (
      <div className="stamp-screen">
        <div className="ss-text"><b className="ss-title">Метка не найдена</b><span className="ss-sub">Возможно, место уже не участвует в сезоне</span></div>
        <div className="ss-actions"><button className="ss-btn light" onClick={onClose}>Открыть Мэтч</button></div>
      </div>
    )
  }

  activeDistricts() // считает цели районов по текущему набору мест
  const d = districtOf(p)
  const inDistrict = b.stamps().filter((x) => districtOf(placeById(x.id)!).id === d.id).length
  const before = levelOf(res.xpBefore), after = levelOf(res.xpAfter)
  const s = b.stats()
  const push = TASKS.find((t) => t.id === 'push')!
  const lvUp = after.lvl > before.lvl

  const down = (e: React.PointerEvent) => { idle.current?.stop(); (e.currentTarget as Element).setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, ry: ry.get(), rx: rx.get() } }
  const move = (e: React.PointerEvent) => {
    if (!drag.current) return
    ry.set(drag.current.ry + (e.clientX - drag.current.x) * 0.6)
    rx.set(Math.max(-35, Math.min(35, drag.current.rx - (e.clientY - drag.current.y) * 0.3)))
  }
  const up = () => {
    if (!drag.current) return
    drag.current = null
    // докручиваем до ближайшей стороны и снова покачиваемся
    const target = Math.round(ry.get() / 180) * 180
    animate(rx, 0, { type: 'spring', stiffness: 80, damping: 12 })
    animate(ry, target, { type: 'spring', stiffness: 60, damping: 10 }).then(() => { ry.set(target % 360); if (Math.abs(target % 360) < 1) wobble() })
  }

  return (
    <motion.div className="stamp-screen" initial={false} exit={{ opacity: 0 }} style={{ ['--dc' as string]: d.color }}>
      <div className="ss-rays" aria-hidden="true" />
      <motion.div className="ss-glow" style={{ opacity: glow }} aria-hidden="true" />
      <span className="ss-kicker">Штамп за поход</span>

      <div className="coin-stage" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <motion.div className="coin" style={{ rotateY: ry, rotateX: rx, y }}>
          {Array.from({ length: EDGE }, (_, i) => (
            <i key={i} className="coin-edge" style={{ transform: `translateZ(${(-i * 0.09).toFixed(2)}em)` }} />
          ))}
          <div className="coin-face front">
            <StampMark name={p.name} ring={d.name} date={stampDate(res.stamp.at)} color={d.color} ink={d.ink} size="100%" rough={false} />
            <motion.i className="coin-shine" style={{ backgroundPositionX: shine }} />
          </div>
          <div className="coin-face back" style={{ transform: `translateZ(${(-(EDGE - 1) * 0.09).toFixed(2)}em) rotateY(180deg)` }}>
            <span className="coin-back">
              <b>Альфа<br />Мэтч</b>
              <small>Паспорт района</small>
              <small>Зима 2026/27</small>
            </span>
            <motion.i className="coin-shine" style={{ backgroundPositionX: shine }} />
          </div>
        </motion.div>
      </div>

      <motion.div className="ss-text" initial={{ opacity: 0, y: 24 }} animate={landed ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.45 }}>
        <span className="ss-caps">{res.fresh ? 'Штамп получен' : 'Этот штамп уже у вас'}</span>
        <b className="ss-title">{p.name}</b>
        <span className="ss-sub">{d.name}: {Math.min(inDistrict, d.goal)} из {d.goal}{inDistrict >= d.goal ? `, вы свой ${d.inName}` : ` до титула «Свой ${d.inName}»`}</span>
      </motion.div>

      <motion.div className="ss-pass" initial={{ opacity: 0, y: 24 }} animate={landed ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.45, delay: 0.15 }}>
        <div className="row between">
          <b>{lvUp ? `Новый уровень ${after.lvl}!` : `Уровень ${after.lvl}`}</b>
          {res.gained > 0 && <b className="ss-gain">+{res.gained} опыта</b>}
        </div>
        <XpBar pct={after.pct} from={lvUp ? 0 : before.pct} light />
        {p.partner && <span className="ss-note">Следы Пуша: {Math.min(push.goal, push.of(s))} из {push.goal}. Кешбэк 7% за этот поход придёт с оплатой картой</span>}
        {!p.partner && <span className="ss-note">{s.stamps} {plural(s.stamps, 'штамп', 'штампа', 'штампов')} в паспорте, {s.districts} {plural(s.districts, 'район', 'района', 'районов')} из 7</span>}
      </motion.div>

      <motion.div className="ss-actions" initial={{ opacity: 0 }} animate={landed ? { opacity: 1 } : {}} transition={{ delay: 0.3 }}>
        <button className="ss-btn ghost" onClick={onClose}>Готово</button>
        <button className="ss-btn light" onClick={onPassport}>Открыть паспорт</button>
      </motion.div>
    </motion.div>
  )
}
