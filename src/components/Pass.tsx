import { motion } from 'motion/react'
import { Icon } from './Icon'
import { Avatar } from './Avatar'
import { AlfaMark } from './Brand'
import { TASK_KIND, type Reward, type Stats, type Task } from '../data/pass'

/** Полоса опыта уровня. from — откуда анимировать (доля 0…1) */
export function XpBar({ pct, from, light }: { pct: number; from?: number; light?: boolean }) {
  return (
    <div className={`xp-bar ${light ? 'light' : ''}`}>
      <motion.i initial={{ width: `${(from ?? pct) * 100}%` }} animate={{ width: `${pct * 100}%` }} transition={{ duration: 1.1, ease: [0.2, 0.7, 0.2, 1], delay: 0.2 }} />
    </div>
  )
}

export function TaskRow({ t, s, onOpen }: { t: Task; s: Stats; onOpen?: () => void }) {
  const v = Math.min(t.goal, t.of(s))
  const done = v >= t.goal
  return (
    <button className={`task k-${t.kind} ${done ? 'done' : ''}`} onClick={onOpen} disabled={!onOpen}>
      <span className="task-kind caps">{TASK_KIND[t.kind]}{t.partner ? `: ${t.partner}` : ''}</span>
      <b className="task-title">{t.title}</b>
      <span className="task-text">{t.text}</span>
      <div className="task-foot">
        {t.goal <= 6 ? (
          <span className="task-steps">{Array.from({ length: t.goal }, (_, i) => <i key={i} className={i < v ? 'on' : ''} />)}</span>
        ) : <XpBar pct={v / t.goal} />}
        <span className="task-xp">{done ? <><Icon n="check" s={18} w={2.6} /> Выполнено</> : `${v} из ${t.goal}, +${t.xp} опыта`}</span>
      </div>
    </button>
  )
}

/** Небольшая картинка награды без пиктограмм: рамка показана на аватаре, титул — стикером, звук — волной */
export function RewardArt({ r, me }: { r: Reward; me: { name: string; color: string; photo?: string | null } }) {
  switch (r.kind) {
    case 'frame': return <span className="r-art"><Avatar u={{ ...me, frame: r.frame }} size={52} /></span>
    case 'title': case 'poster': return <span className="r-art title"><b>{r.titleText}</b></span>
    case 'sound': return <span className="r-art wave">{[5, 11, 17, 9, 14, 6, 12].map((h, i) => <i key={i} style={{ height: `${h / 16}rem`, animationDelay: `${i * 0.09}s` }} />)}</span>
    case 'cashback': return <span className="r-art cash"><b>{r.title.includes('×2') ? '×2' : '+1%'}</b></span>
    case 'event': return <span className="r-art ticket"><b>+1</b></span>
    case 'gift': return <span className="r-art gift"><AlfaMark s={11} color="#EF3124" /><b>{r.art}</b></span>
    case 'effect': return <span className="r-art fx">{Array.from({ length: 7 }, (_, i) => <i key={i} style={{ ['--a' as string]: `${i * 51}deg`, animationDelay: `${i * 0.12}s` }} />)}</span>
    default:
      if (r.title.includes('голос')) return <span className="r-art gold"><b>ДА</b></span>
      if (r.title.includes('Карта')) return <span className="r-art card"><i /></span>
      return <span className="r-art perk"><b>{r.title.includes('опыт') ? '×2' : r.title.includes('раньше') ? '−1 д' : '★'}</b></span>
  }
}
