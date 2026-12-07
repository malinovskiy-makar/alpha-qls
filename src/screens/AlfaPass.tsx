import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Icon } from '../components/Icon'
import { RewardArt, XpBar } from '../components/Pass'
import { AlfaMark } from '../components/Brand'
import { useBackend } from '../lib/useBackend'
import { useNav } from '../lib/nav'
import { MAX_LEVEL, REWARDS, SEASON, XP, daysLeft, levelOf, unlocked, type Reward } from '../data/pass'
import { celebrate, clearConfetti, sound } from '../lib/feedback'
import { plural } from './Feed'

// Alfa Pass: уровень сезона, задания и две дорожки наград. Бесплатная открыта всем, Мэтч+ даёт больше.
export function AlfaPass() {
  const b = useBackend()
  const nav = useNav()
  const me = b.me()
  const prefs = b.prefs()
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
      <header className="row gap-16 center-y">
        <button className="icon-btn" aria-label="Назад" onClick={nav.back}><Icon n="back" s={24} w={2.4} /></button>
        <span className="alfa-badge" aria-hidden="true"><AlfaMark s={22} color="#fff" /></span>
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

      <section className={`plus-sell ${prefs.plus ? 'on' : ''}`}>
        <div className="row between center-y">
          <span className="plus-logo">Мэтч<b>+</b></span>
          <span className="plus-price">{prefs.plus ? 'Подключён' : '249 ₽ в месяц или кешбэком'}</span>
        </div>
        <b className="plus-head">Подарки у партнёров Альфы на каждом уровне</b>
        <div className="plus-gifts">
          {REWARDS.filter((r) => r.plus?.kind === 'gift').slice(0, 4).map((r) => (
            <span key={r.lvl} className="plus-gift"><RewardArt r={r.plus!} me={me} /><span>{r.plus!.title}</span></span>
          ))}
        </div>
        <div className="plus-points">
          <span><b>×2</b> опыта за походы с друзьями</span>
          <span><b>10%</b> кешбэк в выходные у партнёров</span>
          <span><b>{REWARDS.filter((r) => r.plus).length}</b> наград вместо {REWARDS.filter((r) => r.free).length}</span>
        </div>
        {prefs.plus
          ? <button className="btn ghost-light" onClick={() => setPlusSheet(true)}><Icon n="check" s={20} w={2.6} /> Мэтч+ подключён</button>
          : <button className="btn white" onClick={() => setPlusSheet(true)}>Попробовать месяц бесплатно</button>}
        <span className="plus-note">Лента, мэтчи и планы бесплатны и без подписки</span>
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
                <span><Icon n="check" s={20} w={2.6} />Подарки у партнёров: кофе, закуска на компанию, час караоке, прокат коньков</span>
                <span><Icon n="check" s={20} w={2.6} />Кешбэк ×2 у партнёра сезона и 10% в выходные</span>
                <span><Icon n="check" s={20} w={2.6} />Билеты на события партнёров на день раньше</span>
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
