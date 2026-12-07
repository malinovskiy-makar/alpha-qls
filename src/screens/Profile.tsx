import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Icon } from '../components/Icon'
import { Avatar } from '../components/Avatar'
import { Sticker } from '../components/Sticker'
import { Photo } from '../components/Photo'
import { AvatarSheet } from '../components/AvatarSheet'
import { StampMark, stampDate } from '../components/StampMark'
import { TaskRow, XpBar } from '../components/Pass'
import { useBackend } from '../lib/useBackend'
import { useNav } from '../lib/nav'
import { CATEGORY_LABEL, placeById, type Category } from '../data/places'
import { activeDistricts, districtOf, districtPlaces, type District } from '../data/districts'
import { DistrictMap } from '../components/DistrictMap'
import { REWARDS, SEASON, TASKS, daysLeft, levelOf } from '../data/pass'
import type { Stamp } from '../lib/backend'
import { plural } from './Feed'

export function Profile() {
  const b = useBackend()
  const nav = useNav()
  const me = b.me()
  const prefs = b.prefs()
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(me.name)
  const [avaSheet, setAvaSheet] = useState(false)
  const stamps = b.stamps()
  const s = b.stats()
  const xp = b.xp()
  const lv = levelOf(xp)
  const next = REWARDS.find((r) => r.lvl > lv.lvl && r.free)
  const title = prefs.title ?? autoTitle(b.myReactions())
  const counts = new Map<string, number>()
  stamps.forEach((x) => { const d = districtOf(placeById(x.id)!); counts.set(d.id, (counts.get(d.id) ?? 0) + 1) })
  const dists = activeDistricts()
  const own = dists.filter((d) => (counts.get(d.id) ?? 0) >= d.goal).length
  const openTasks = TASKS.filter((t) => t.of(s) < t.goal).slice(0, 2)

  return (
    <div className="screen scroll pad profile">
      <header className="prof-head">
        <button className="prof-ava" onClick={() => setAvaSheet(true)} aria-label="Изменить фото профиля">
          <Avatar u={me} size={128} />
          <span className="cam-badge"><Icon n="camera" s={22} /></span>
        </button>
        <div className="col gap-10 grow min0">
          {editing ? (
            <form className="row gap-10" onSubmit={(e) => { e.preventDefault(); b.setName(name); setEditing(false) }}>
              <input className="name-input grow" value={name} autoFocus maxLength={24} onChange={(e) => setName(e.target.value)} aria-label="Ваше имя" />
              <button className="btn light s">Готово</button>
            </form>
          ) : (
            <button className="name-btn row gap-12" onClick={() => { setName(me.name); setEditing(true) }} aria-label="Изменить имя">
              <h1 className="h1 ellipsis">{me.name}</h1><span className="edit-ic"><Icon n="edit" s={20} /></span>
            </button>
          )}
          <div className="row gap-10 wrap">
            <Sticker bg="var(--lilac)" rot={-2}>{title}</Sticker>
            <span className="muted">В Мэтче с декабря</span>
          </div>
        </div>
      </header>

      <motion.button className="pass-card" onClick={() => nav.push({ kind: 'pass' })} whileTap={{ scale: 0.98 }}>
        <div className="row between">
          <span className="caps">Alfa Pass. {SEASON.full}</span>
          <span className="caps">{prefs.plus ? 'Мэтч+' : 'Бесплатно'}</span>
        </div>
        <div className="row gap-18 center-y">
          <b className="pass-lvl">{lv.lvl}</b>
          <div className="col gap-8 grow">
            <b className="t-22">Уровень {lv.lvl}</b>
            <XpBar pct={lv.pct} light />
            <span className="pass-sub">{lv.into} из {lv.need} опыта{next ? `. Дальше: ${next.free!.title}` : ''}</span>
          </div>
        </div>
        <div className="row between center-y">
          <span className="pass-sub">До конца сезона {daysLeft()} {plural(daysLeft(), 'день', 'дня', 'дней')}</span>
          <span className="pass-link">Награды и Мэтч+ <Icon n="chev" s={18} /></span>
        </div>
      </motion.button>

      <section className="passport">
        <div className="pp-head">
          <span className="pp-kicker"><Icon n="nfc" s={18} /> NFC-штампы</span>
          <h2 className="pp-title">Паспорт знатока города</h2>
          <p className="pp-text">Приложите телефон к NFC-метке на входе, и в паспорт ляжет штамп района. Соберите районы Москвы и станьте в них своим.</p>
          <div className="pp-stats">
            <span><b>{s.stamps}</b> {plural(s.stamps, 'штамп', 'штампа', 'штампов')}</span>
            <span><b>{s.districts}</b> из {dists.length} районов</span>
            <span><b>{own}</b> {plural(own, 'свой район', 'своих района', 'своих районов')}</span>
          </div>
        </div>
        <div className="stamp-strip">
          {stamps.length ? [...stamps].reverse().slice(0, 5).map((x, i) => {
            const p = placeById(x.id)!, d = districtOf(p)
            return (
              <motion.button key={x.id} className="strip-stamp" onClick={() => nav.push({ kind: 'place', id: p.id })}
                initial={{ scale: 0.6, opacity: 0, rotate: -20 }} animate={{ scale: 1, opacity: 1, rotate: [-9, 6, -4, 8, -6][i] }} transition={{ type: 'spring', bounce: 0.5, delay: i * 0.06 }}>
                <StampMark name={p.name} ring={d.name} date={stampDate(x.at)} color={d.color} ink={d.ink} size="8rem" />
              </motion.button>
            )
          }) : Array.from({ length: 4 }, (_, i) => <span key={i} className="stamp-slot">{i === 0 ? 'Первый штамп ждёт' : ''}</span>)}
        </div>
        <button className="pp-map" onClick={() => nav.push({ kind: 'districts' })}>
          <DistrictMap counts={counts} labels={false} />
          <span className="pp-map-cta"><Icon n="map" s={20} /> Карта районов Москвы <Icon n="chev" s={18} /></span>
        </button>
      </section>

      <section className="col gap-16">
        <div className="row between baseline">
          <h2 className="display-s">Задания</h2>
          
        </div>
        <div className="grid-2 gap-16">
          {[...openTasks, ...TASKS.filter((t) => !openTasks.includes(t))].slice(0, 4).map((t) => <TaskRow key={t.id} t={t} s={s} onOpen={t.placeId ? () => nav.push({ kind: 'place', id: t.placeId! }) : undefined} />)}
        </div>
      </section>

      <motion.button className="season-card" onClick={() => nav.push({ kind: 'season' })} whileTap={{ scale: 0.98 }}>
        <div className="col gap-6 grow">
          <span className="caps">Итоги сезона</span>
          <b className="t-22">Ваша зима в цифрах</b>
          <span>Штампы, районы, мэтчи и с кем чаще всего совпадали</span>
        </div>
        <div className="season-mini">
          <b>{s.stamps}</b><span>{plural(s.stamps, 'штамп', 'штампа', 'штампов')}</span>
          <b>{s.matches}</b><span>{plural(s.matches, 'мэтч', 'мэтча', 'мэтчей')}</span>
        </div>
      </motion.button>

      <section className="col gap-16">
        <h2 className="display-s">Настройки</h2>
        <div className="settings">
          <label className="setting">
            <Icon n="phone" s={22} /><span className="grow">Пуш о мэтчах и планах</span>
            <input type="checkbox" role="switch" className="switch" checked={prefs.push} onChange={(e) => b.setPrefs({ push: e.target.checked })} />
          </label>
          <label className="setting">
            <Icon n="sound" s={22} /><span className="grow">Звуки свайпа и мэтча</span>
            <input type="checkbox" role="switch" className="switch" checked={b.sound()} onChange={(e) => b.setSound(e.target.checked)} />
          </label>
          <button className="setting" onClick={() => { b.reset(); nav.toast('Лента начата заново'); nav.setTab('feed') }}>
            <Icon n="reset" s={22} /><span className="grow left">Начать ленту заново</span><Icon n="chev" s={20} />
          </button>
        </div>
      </section>

      <AnimatePresence>
        {avaSheet && <AvatarSheet key="ava" photo={b.avatar()} onSave={(u) => { b.setAvatar(u); nav.toast(u ? 'Фото обновлено' : 'Фото удалено') }} onClose={() => setAvaSheet(false)} />}
      </AnimatePresence>
    </div>
  )
}

export function DistrictSheet({ d, mine, onClose }: { d: District; mine: Stamp[]; onClose: () => void }) {
  const nav = useNav()
  const got = new Map(mine.map((x) => [x.id, x]))
  const list = districtPlaces(d.id)
  const places = [...list.filter((p) => got.has(p.id)), ...list.filter((p) => !got.has(p.id))].slice(0, 9)
  const left = Math.max(0, d.goal - mine.length)
  return (
    <motion.div className="sheet-backdrop" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.section className="sheet district-sheet" role="dialog" aria-label={d.name} onClick={(e) => e.stopPropagation()}
        initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', bounce: 0.1, visualDuration: 0.35 }}>
        <i className="sheet-handle" aria-hidden="true" />
        <div className="col gap-6">
          <h2 className="h2">{d.name}</h2>
          <span className="muted">{left ? `Ещё ${left} ${plural(left, 'штамп', 'штампа', 'штампов')} до титула «Свой ${d.inName}»` : `Титул «Свой ${d.inName}» ваш`}</span>
        </div>
        <div className="dist-places">
          {places.map((p) => {
            const st = got.get(p.id)
            return (
              <button key={p.id} className={`dist-place ${st ? 'on' : ''}`} onClick={() => { onClose(); nav.push({ kind: 'place', id: p.id }) }}>
                {st ? <StampMark name={p.name} ring={d.name} date={stampDate(st.at)} color={d.color} ink={d.ink} size="5.5rem" rot={-6} />
                  : <span className="dist-empty"><Photo p={p} className="dist-photo" /></span>}
                <b className="ellipsis2">{p.name}</b>
                <span className="muted s">{st ? (st.how === 'nfc' ? 'Метка на входе' : 'Оплата картой') : p.partner ? 'Партнёр, метка NFC' : 'Оплата картой Альфы'}</span>
              </button>
            )
          })}
        </div>
      </motion.section>
    </motion.div>
  )
}

function autoTitle(r: Record<string, string>) {
  const c: Partial<Record<Category, number>> = {}
  Object.entries(r).forEach(([id, v]) => { const p = placeById(id); if (v === 'want' && p?.category) c[p.category] = (c[p.category] ?? 0) + 1 })
  const k = (Object.keys(c) as Category[]).sort((a, z) => (c[z] ?? 0) - (c[a] ?? 0))[0]
  const top = k ? CATEGORY_LABEL[k].toLowerCase() : null
  return top === 'кофейни' ? 'Кофейный разведчик' : top === 'бары' ? 'Ночной исследователь' : top === 'еда' ? 'Гастроисследователь' : top === 'активное' ? 'Движ-мейкер' : 'Исследователь района'
}
