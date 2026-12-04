import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Icon } from '../components/Icon'
import { RewardArt, TaskRow, XpBar } from '../components/Pass'
import { useBackend } from '../lib/useBackend'
import { useNav } from '../lib/nav'
import { MAX_LEVEL, REWARDS, SEASON, TASKS, XP, daysLeft, levelOf, unlocked, type Reward } from '../data/pass'
import { celebrate, clearConfetti, sound } from '../lib/feedback'
import { plural } from './Feed'

// Alfa Pass: уровень сезона, задания и две дорожки наград. Бесплатная открыта всем, Мэтч+ даёт больше.
export function AlfaPass() {
  const b = useBackend()
  const nav = useNav()
  const me = b.me()
  const prefs = b.prefs()
  const s = b.stats()
  const lv = levelOf(b.xp())
  const open = unlocked(lv.lvl, prefs.plus)
  const [plusSheet, setPlusSheet] = useState(false)

  const use = (r: Reward) => {
    if (r.frame) { b.setPrefs({ frame: r.frame }); nav.toast(`Рамка «${r.title.split('«')[1]?.replace('»', '') ?? ''}» на аватаре`) }
    if (r.titleText) { b.setPrefs({ title: r.titleText }); nav.toast(`Титул «${r.titleText}» в профиле`) }
  }
  const inUse = (r: Reward) => (r.frame && prefs.frame === r.frame) || (r.titleText && prefs.title === r.titleText) || (r.fx && prefs.fx.includes(r.fx))
  const usable = (r: Reward) => (r.frame && open.frames.includes(r.frame)) || (r.titleText && open.titles.includes(r.titleText)) || (r.fx && open.fx.includes(r.fx))
  const toggleFx = (r: Reward) => {
    if (!r.fx) return
    const on = prefs.fx.includes(r.fx)
    b.setPrefs({ fx: on ? prefs.fx.filter((x) => x !== r.fx) : [...prefs.fx, r.fx] })
    if (!on) {
      if (r.fx === 'bells') sound.match()
      else if (r.fx === 'snow') sound.want()
      else { clearConfetti(); celebrate(0.5, 0.5) }
    }
    nav.toast(on ? `«${r.title}» выключен` : `«${r.title}» включён`)
  }

  return (
    <div className="screen scroll pad pass-page">
      <header className="row gap-16">
        <button className="icon-btn" aria-label="Назад" onClick={nav.back}><Icon n="back" s={24} w={2.4} /></button>
        <div className="col gap-2">
          <h1 className="h1">Alfa Pass</h1>
          <span className="muted">{SEASON.full}, осталось {daysLeft()} {plural(daysLeft(), 'день', 'дня', 'дней')}</span>
        </div>
      </header>

      <section className="pass-hero">
        <div className="lvl-ring" style={{ ['--v' as string]: `${lv.pct * 360}deg` }}><b>{lv.lvl}</b><span>уровень</span></div>
        <div className="col gap-12 grow">
          <b className="t-22">{lv.lvl >= MAX_LEVEL ? 'Сезон пройден' : `До уровня ${lv.lvl + 1}: ${lv.need - lv.into} опыта`}</b>
          <XpBar pct={lv.pct} />
          <div className="xp-ways">
            <span><b>+{XP.stamp}</b> штамп</span>
            <span><b>+{XP.match}</b> мэтч</span>
            <span><b>+{XP.visit}</b> оценка</span>
            <span><b>+{XP.want}</b> «хочу»</span>
          </div>
        </div>
      </section>

      <motion.button className={`plus-card ${prefs.plus ? 'on' : ''}`} onClick={() => setPlusSheet(true)} whileTap={{ scale: 0.98 }}>
        <div className="col gap-6 grow">
          <b className="t-22">{prefs.plus ? 'Мэтч+ подключён' : 'Мэтч+ за 249 ₽ в месяц или кешбэком'}</b>
          <span>{prefs.plus ? 'Опыт за походы с друзьями удваивается, награды справа открыты' : 'Вдвое больше опыта за походы с друзьями и награды справа'}</span>
        </div>
        <Icon n="chev" s={22} />
      </motion.button>

      <section className="col gap-16">
        <h2 className="display-s">Задания</h2>
        <div className="grid-2 gap-16">
          {TASKS.map((t) => <TaskRow key={t.id} t={t} s={s} onOpen={t.placeId ? () => nav.push({ kind: 'place', id: t.placeId! }) : undefined} />)}
        </div>
      </section>

      <section className="col gap-16">
        <div className="track-head">
          <h2 className="display-s">Награды</h2>
          <span className="caps">Бесплатно</span>
          <span className="caps plus">Мэтч+</span>
        </div>
        <div className="track">
          {REWARDS.map((row) => {
            const reached = lv.lvl >= row.lvl
            const isNext = !reached && REWARDS.find((x) => x.lvl > lv.lvl)?.lvl === row.lvl
            return (
              <div key={row.lvl} className={`track-row ${reached ? 'reached' : ''} ${isNext ? 'next' : ''}`}>
                <span className="track-lvl">{row.lvl}</span>
                {[row.free, row.plus].map((r, i) => r ? (
                  <div key={i} className={`reward ${i ? 'is-plus' : ''} ${reached && (!i || prefs.plus) ? 'open' : 'locked'}`}>
                    <RewardArt r={r} me={me} />
                    <div className="col gap-2 min0 grow">
                      <b>{r.title}</b>
                      <span>{r.text}</span>
                    </div>
                    {usable(r) && (r.fx
                      ? <button className={`btn s ${inUse(r) ? 'ghost' : 'light'}`} onClick={() => toggleFx(r)}>{inUse(r) ? 'Выключить' : 'Включить'}</button>
                      : inUse(r) ? <span className="r-state">Надето</span>
                        : <button className="btn light s" onClick={() => use(r)}>{r.frame ? 'Надеть' : 'Выбрать'}</button>)}
                    {!(reached && (!i || prefs.plus)) && <span className="r-lock"><Icon n="lock" s={18} /></span>}
                  </div>
                ) : <div key={i} className="reward empty" />)}
              </div>
            )
          })}
        </div>
      </section>

      <AnimatePresence>
        {plusSheet && (
          <motion.div className="sheet-backdrop" onClick={() => setPlusSheet(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.section className="sheet" role="dialog" aria-label="Мэтч+" onClick={(e) => e.stopPropagation()}
              initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', bounce: 0.1, visualDuration: 0.35 }}>
              <i className="sheet-handle" aria-hidden="true" />
              <h2 className="h2">Мэтч+</h2>
              <div className="plus-list">
                <span><Icon n="check" s={20} w={2.6} />Вдвое больше опыта за походы с друзьями</span>
                <span><Icon n="check" s={20} w={2.6} />Награды правой дорожки: салют, золотая рамка, закрытое событие Альфы</span>
                <span><Icon n="check" s={20} w={2.6} />Предложения партнёров на день раньше</span>
              </div>
              <span className="muted">249 ₽ в месяц или кешбэком Альфы. Лента, мэтчи и планы бесплатны и без подписки</span>
              {prefs.plus ? (
                <button className="btn ghost" onClick={() => { b.setPrefs({ plus: false }); setPlusSheet(false); nav.toast('Мэтч+ отключён') }}>Отключить</button>
              ) : (
                <button className="btn red" onClick={() => { b.setPrefs({ plus: true }); setPlusSheet(false); celebrate(0.5, 0.6); nav.toast('Пробный месяц Мэтч+ подключён') }}>Попробовать месяц бесплатно</button>
              )}
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
