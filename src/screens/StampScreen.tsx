import { useEffect, useRef, useState } from 'react'
import { animate, motion, useAnimationFrame, useMotionValue, useTransform } from 'motion/react'
import { StampMark, stampDate, stampLook } from '../components/StampMark'
import { XpBar } from '../components/Pass'
import { useBackend } from '../lib/useBackend'
import { FINAL_STAMP, placeById } from '../data/places'
import { activeDistricts, districtOf } from '../data/districts'
import { levelOf } from '../data/pass'
import { celebrate } from '../lib/feedback'
import type { StampHow, StampResult } from '../lib/backend'
import { plural } from './Feed'

const EDGE = 18 // слоёв ребра медали: чем больше, тем ровнее торец при повороте
const AUTO = 28 // скорость собственного вращения, градусов в секунду (полный оборот ~13 с)

// «Штамп получен»: открывается по ссылке из NFC-метки или QR (?stamp=<id>) и кнопкой на странице места.
// Медаль падает сверху, дальше медленно крутится сама. Её можно раскрутить пальцем: после отпускания
// она по инерции замедляется и снова переходит на своё медленное вращение.
export function StampScreen({ id, how, onClose, onPassport }: { id: string; how: StampHow; onClose: () => void; onPassport: () => void }) {
  const b = useBackend()
  const p = placeById(id)
  const [res, setRes] = useState<StampResult | null>(null)
  const once = useRef(false)
  const ry = useMotionValue(-540)
  const rx = useMotionValue(18)
  const y = useMotionValue(-520)
  const shine = useTransform(ry, (v) => `${50 + Math.sin((v * Math.PI) / 180) * 70}%`)
  const glare = useTransform(ry, (v) => `${50 - Math.sin((v * Math.PI) / 180) * 40}% 30%`)
  const glow = useTransform(ry, (v) => 0.35 + Math.abs(Math.cos((v * Math.PI) / 180)) * 0.45)
  const shadow = useTransform(ry, (v) => 0.55 + Math.abs(Math.cos((v * Math.PI) / 180)) * 0.45)
  const [landed, setLanded] = useState(false)
  const spin = useRef({ live: false, drag: false, vel: AUTO, lastX: 0, lastY: 0, lastT: 0, rx0: 0, t: 0 })

  // Штамп ставим один раз при открытии (в StrictMode эффект вызывается дважды)
  useEffect(() => {
    if (once.current || !p) return
    once.current = true
    setRes(b.addStamp(id, how))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Падение и раскрутка при появлении, затем медленное вращение
  useEffect(() => {
    if (!res) return
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) { ry.set(0); rx.set(0); y.set(0); setLanded(true); return }
    animate(y, 0, { type: 'spring', stiffness: 120, damping: 13, mass: 1.1 })
    animate(rx, 6, { duration: 1.6, ease: [0.2, 0.7, 0.2, 1] })
    const a = animate(ry, 0, { duration: 2, ease: [0.16, 0.8, 0.24, 1] })
    void a.then(() => { spin.current.live = true; spin.current.vel = AUTO * 0.4 })
    const t = setTimeout(() => { setLanded(true); if (res.fresh) celebrate(0.5, 0.36) }, 900)
    return () => { clearTimeout(t); a.stop() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [res])

  useAnimationFrame((time, delta) => {
    const s = spin.current
    if (!s.live || s.drag) return
    const dt = Math.min(delta, 50) / 1000
    s.t = time / 1000
    // инерция: скорость плавно возвращается к собственной, направление сохраняется
    const dir = s.vel < 0 ? -1 : 1
    s.vel += (dir * AUTO - s.vel) * Math.min(1, dt * 1.6)
    ry.set(ry.get() + s.vel * dt)
    // лёгкое покачивание по вертикальной оси, чтобы медаль «дышала»
    rx.set(rx.get() + ((6 + Math.sin(s.t * 0.9) * 5) - rx.get()) * Math.min(1, dt * 3))
  })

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
  const final = p.id === FINAL_STAMP.id
  const d = districtOf(p)
  const color = stampLook(p).color
  const inDistrict = b.stamps().filter((x) => districtOf(placeById(x.id)!).id === d.id).length
  const before = levelOf(res.xpBefore), after = levelOf(res.xpAfter)
  const s = b.stats()
  const lvUp = after.lvl > before.lvl

  const down = (e: React.PointerEvent) => {
    const s = spin.current
    ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
    s.drag = true; s.live = true; s.lastX = e.clientX; s.lastY = e.clientY; s.lastT = performance.now(); s.vel = 0
  }
  const move = (e: React.PointerEvent) => {
    const s = spin.current
    if (!s.drag) return
    const now = performance.now(), dx = e.clientX - s.lastX, dy = e.clientY - s.lastY
    const deg = dx * 0.55
    ry.set(ry.get() + deg)
    rx.set(Math.max(-30, Math.min(30, rx.get() - dy * 0.3)))
    const v = (deg / Math.max(8, now - s.lastT)) * 1000
    s.vel = s.vel * 0.6 + v * 0.4
    s.lastX = e.clientX; s.lastY = e.clientY; s.lastT = now
  }
  const up = () => {
    const s = spin.current
    if (!s.drag) return
    s.drag = false
    s.vel = Math.max(-900, Math.min(900, s.vel))
    if (Math.abs(s.vel) < AUTO) s.vel = (s.vel < 0 ? -1 : 1) * AUTO
  }

  const glass = <>
    <motion.i className="coin-glare" style={{ backgroundPosition: glare }} />
    <motion.i className="coin-shine" style={{ backgroundPositionX: shine }} />
    <i className="coin-rim" />
  </>

  return (
    <motion.div className="stamp-screen" initial={false} exit={{ opacity: 0 }} style={{ ['--dc' as string]: color }}>
      <div className="ss-blobs" aria-hidden="true"><i /><i /><i /></div>
      <motion.div className="ss-glow" style={{ opacity: glow }} aria-hidden="true" />
      <span className="ss-kicker">{final ? 'Штамп финала' : res.stamp.how === 'card' ? 'Штамп за оплату картой Альфы' : 'Штамп за поход'}</span>

      <div className="coin-stage" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <motion.div className="coin" style={{ rotateY: ry, rotateX: rx, y }}>
          {Array.from({ length: EDGE }, (_, i) => (
            <i key={i} className="coin-edge" style={{ transform: `translateZ(${(-i * 0.08).toFixed(2)}em)` }} />
          ))}
          <div className="coin-face front">
            <StampMark {...stampLook(p)} date={stampDate(res.stamp.at)} size="100%" rough={false} />
            {glass}
          </div>
          <div className="coin-face back" style={{ transform: `translateZ(${(-(EDGE - 1) * 0.08).toFixed(2)}em) rotateY(180deg)` }}>
            <span className="coin-back">
              <b>Альфа<br />Мэтч</b>
              <small>Паспорт знатока города</small>
              <small>Зима 2026/27</small>
            </span>
            {glass}
          </div>
        </motion.div>
        <motion.i className="coin-floor" style={{ scaleX: shadow, y }} aria-hidden="true" />
      </div>

      <motion.div className="ss-text" initial={{ opacity: 0, y: 24 }} animate={landed ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.45 }}>
        <span className="ss-caps">{final ? (res.fresh ? 'Штамп получен' : `Получен ${stampDate(res.stamp.at)}`) : res.fresh ? 'Штамп получен' : 'Этот штамп уже у вас'}</span>
        <b className="ss-title">{final ? 'Финал Cup Moscow 2026' : p.name}</b>
        <span className="ss-sub">{final ? 'Вы были на защите команды QLS. Альфа Мэтч на финале Changellenge >> Cup Moscow 2026' : `${d.name}: ${Math.min(inDistrict, d.goal)} из ${d.goal}${inDistrict >= d.goal ? `, вы свой ${d.inName}` : ` до титула «Свой ${d.inName}»`}`}</span>
      </motion.div>

      {!final && (
        <motion.div className="ss-pass" initial={{ opacity: 0, y: 24 }} animate={landed ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.45, delay: 0.15 }}>
          <div className="row between">
            <b>{lvUp ? `Новый уровень ${after.lvl}!` : `Уровень ${after.lvl}`}</b>
            {res.gained > 0 && <b className="ss-gain">+{res.gained} опыта</b>}
          </div>
          <XpBar pct={after.pct} from={lvUp ? 0 : before.pct} light />
          <span className="ss-note">{s.stamps} {plural(s.stamps, 'штамп', 'штампа', 'штампов')} в паспорте, {s.districts} {plural(s.districts, 'район', 'района', 'районов')}</span>
        </motion.div>
      )}

      <motion.div className="ss-actions" initial={{ opacity: 0 }} animate={landed ? { opacity: 1 } : {}} transition={{ delay: 0.3 }}>
        {res.fresh || !final ? <>
          <button className="ss-btn ghost" onClick={onClose}>Готово</button>
          <button className="ss-btn light" onClick={onPassport}>Открыть паспорт</button>
        </> : <button className="ss-btn light" onClick={onClose}>Закрыть</button>}
      </motion.div>
    </motion.div>
  )
}
