import { useState } from 'react'
import { Icon } from '../components/Icon'
import { Sticker } from '../components/Sticker'
import { useBackend } from '../lib/useBackend'
import { useNav } from '../lib/nav'
import { CATEGORY_LABEL, placeById, type Category } from '../data/places'
import { plural } from './Feed'

const STAMP_COLORS = ['var(--mint)', 'var(--peach)', 'var(--lilac)', 'var(--sky)', 'var(--pink)', 'var(--lime)']
const STAMP_ROT = [-8, 6, -4, 9, -6, 5, -9, 4, -3, 7]

export function Profile() {
  const b = useBackend()
  const nav = useNav()
  const me = b.me()
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(me.name)
  const r = b.myReactions()
  const wants = Object.entries(r).filter(([, v]) => v === 'want').map(([id]) => placeById(id)!).filter(Boolean)
  const matches = b.matches()
  const stamps = b.stamps().map((id) => placeById(id)!).filter(Boolean)
  const topCat = (() => {
    const c: Partial<Record<Category, number>> = {}
    wants.forEach((p) => p.category && (c[p.category] = (c[p.category] ?? 0) + 1))
    const k = (Object.keys(c) as Category[]).sort((a, z) => (c[z] ?? 0) - (c[a] ?? 0))[0]
    return k ? CATEGORY_LABEL[k].toLowerCase() : null
  })()
  const title = topCat === 'кофейни' ? 'Кофейный разведчик' : topCat === 'бары' ? 'Ночной исследователь' : topCat === 'еда' ? 'Гастроисследователь' : topCat === 'активное' ? 'Движ-мейкер' : 'Исследователь района'
  const challenge = Math.min(3, matches.length)
  const daysLeft = Math.max(1, 31 - new Date().getDate())

  return (
    <div className="screen scroll pad">
      <div className="row gap-22 center-y">
        <span className="big-avatar light" style={{ transform: 'rotate(4deg)' }}>{me.name === 'Вы' ? 'Я' : me.name[0]?.toUpperCase()}</span>
        <div className="col gap-8 grow">
          {editing ? (
            <form className="row gap-10" onSubmit={(e) => { e.preventDefault(); b.setName(name); setEditing(false) }}>
              <input className="name-input" value={name} autoFocus maxLength={24} onChange={(e) => setName(e.target.value)} aria-label="Ваше имя" />
              <button className="btn light s">Готово</button>
            </form>
          ) : (
            <button className="name-btn" onClick={() => setEditing(true)} aria-label="Изменить имя"><h1 className="h1">{me.name}</h1></button>
          )}
          <div className="row gap-10 wrap">
            <Sticker bg="var(--lilac)" rot={-2}>{title}</Sticker>
            <Sticker bg="var(--lime)" fg="#1F2A05" rot={1.5}>{wants.length} {plural(wants.length, '«хочу»', '«хочу»', '«хочу»')} · {matches.length} {plural(matches.length, 'мэтч', 'мэтча', 'мэтчей')}</Sticker>
          </div>
        </div>
      </div>

      <section className="card-block">
        <div className="row between baseline">
          <h2 className="display-s">Паспорт района · зима</h2>
          <b className="t-20">{stamps.length} из 10</b>
        </div>
        <div className="passport">
          {Array.from({ length: 10 }, (_, i) => {
            const p = stamps[i]
            return p ? (
              <div key={i} className="stamp-cell on" style={{ color: STAMP_COLORS[i % 6], transform: `rotate(${STAMP_ROT[i]}deg)` }}>
                <Icon n="stamp" s={28} /><span>{p.name.split(' ')[0]}</span>
              </div>
            ) : <div key={i} className="stamp-cell"><Icon n="plus" s={20} /></div>
          })}
        </div>
        <span className="muted">Штамп ставится по NFC-метке на входе, когда вы пришли вместе с кем-то из компании</span>
      </section>

      <div className="grid-2 gap-16">
        <div className="promo-card" style={{ background: 'var(--peach)', color: '#3A2208', transform: 'rotate(-1deg)' }}>
          <span className="caps row gap-8"><Icon n="flame" s={18} /> Вызов месяца</span>
          <b className="t-22">Три мэтча с друзьями до конца месяца</b>
          <div className="progress-3">{[0, 1, 2].map((i) => <i key={i} className={i < challenge ? 'on' : ''} />)}</div>
          <b>{challenge >= 3 ? 'Выполнено · бонусный штамп ваш' : `${challenge} из 3 · ${daysLeft} ${plural(daysLeft, 'день', 'дня', 'дней')} осталось`}</b>
        </div>
        <div className="promo-card" style={{ background: 'var(--sky)', color: '#0B1F35', transform: 'rotate(1deg)' }}>
          <span className="caps row gap-8"><Icon n="trophy" s={18} /> Итоги сезона</span>
          <b className="t-22">{wants.length ? `${wants.length} ${plural(wants.length, 'место', 'места', 'мест')} в «хочу», ${matches.length} ${plural(matches.length, 'мэтч', 'мэтча', 'мэтчей')}` : 'Сезон только начался'}</b>
          <b>{topCat ? `Любимое: ${topCat}` : 'Свайпайте ленту — здесь появится ваш вкус'}</b>
        </div>
      </div>

      <div className="settings">
        <label className="setting">
          <Icon n="sound" s={22} /><span className="grow">Звуки свайпа и мэтча</span>
          <input type="checkbox" role="switch" className="switch" checked={b.sound()} onChange={(e) => b.setSound(e.target.checked)} />
        </label>
        <button className="setting" onClick={() => { b.reset(); nav.toast('Лента начата заново'); nav.setTab('feed') }}>
          <Icon n="reset" s={22} /><span className="grow left">Начать ленту заново</span><Icon n="chev" s={20} />
        </button>
      </div>
    </div>
  )
}
