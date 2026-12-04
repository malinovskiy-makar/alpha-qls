import { useEffect, useState } from 'react'
import { Icon, type IconName } from '../components/Icon'
import { Photo } from '../components/Photo'
import { AvatarStack } from '../components/Avatar'
import { Sticker } from '../components/Sticker'
import { useBackend } from '../lib/useBackend'
import { useNav } from '../lib/nav'
import { celebrate, sound } from '../lib/feedback'
import { plural } from './Feed'

type Way = 'qr' | 'phone' | 'link'
const WAYS: [Way, IconName, string, string][] = [
  ['qr', 'qr', 'Вместе, у каждого свой телефон', 'Покажу QR-код, все свайпают одновременно'],
  ['phone', 'phone', 'Вместе, один телефон на всех', 'Передаём по кругу, можно без аккаунтов'],
  ['link', 'link', 'По ссылке, каждый сам', 'Сейчас или позже, в Telegram, MAX или СМС'],
]
const WHEN = ['Сегодня вечером', 'Эти выходные', 'Свои даты']

// «Выбрать вместе»: старт подбора всей компанией
export function GroupStart({ id }: { id: string }) {
  const b = useBackend()
  const nav = useNav()
  const c = b.companies().find((x) => x.id === id)
  const [way, setWay] = useState<Way>('qr')
  const [when, setWhen] = useState(1)
  if (!c) return null
  const members = c.members.map((m) => b.friend(m)!)

  return (
    <div className="screen scroll pad has-cta">
      <button className="icon-btn" aria-label="Назад" onClick={nav.back}><Icon n="back" s={24} w={2.4} /></button>
      <h1 className="display-l">Куда пойдём всей компанией?</h1>
      <p className="muted l">Каждый свайпает 20 мест. Мэтч найдёт место и время, которые подходят всем. Чужие ответы скрыты до итога.</p>

      <div className="who-card">
        <span className="caps">С кем</span>
        <b className="t-21 grow">{c.name} · {members.length + 1} {plural(members.length + 1, 'человек', 'человека', 'человек')}</b>
        <AvatarStack users={members.slice(0, 4)} size={38} ring="var(--mint)" />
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

      <div className="col gap-12">
        <span className="caps muted">Когда</span>
        <div className="row gap-10 wrap">
          {WHEN.map((w, i) => (
            <button key={w} className={`chip-toggle ${when === i ? 'on' : ''}`} onClick={() => setWhen(i)}>{w}</button>
          ))}
        </div>
      </div>

      <div className="cta-bottom">
        <button className="btn red" onClick={() => nav.push({ kind: 'groupResult', id })}><Icon n="friends" s={22} /> Позвать компанию</button>
      </div>
    </div>
  )
}

// Итог подбора: место и время. Ничья решается вкусом компании.
export function GroupResult({ id }: { id: string }) {
  const b = useBackend()
  const nav = useNav()
  const c = b.companies().find((x) => x.id === id)
  const picks = b.groupPick(id)
  const [rsvp, setRsvp] = useState<'go' | 'maybe' | 'no'>('go')
  useEffect(() => { sound.match(); celebrate(0.5, 0.3) }, [])
  if (!c || !picks.length) return null
  const [best, ...rest] = picks
  const tie = rest.filter((r) => r.yes === best.yes)

  return (
    <div className="screen scroll pad has-cta">
      <button className="icon-btn" aria-label="Назад" onClick={nav.back}><Icon n="back" s={24} w={2.4} /></button>
      <h1 className="big-sticker left">Решено!</h1>
      <button className="result-hero sticker-frame" onClick={() => nav.push({ kind: 'place', id: best.place.id })}>
        <Photo p={best.place} className="cover" />
        <div className="shade-bot" />
        <div className="result-text">
          <b className="display-m">{best.place.name}</b>
          <span className="t-20">Суббота · 19:00 · {best.place.type.toLowerCase()}</span>
        </div>
      </button>
      <p className="muted l">
        {tie.length
          ? `С ${tie.map((t) => t.place.name).join(' и ')} голосов поровну, но «${best.place.name}» ${best.why || 'ближе к вкусам всей компании'}.`
          : `Больше всего «хочу» в компании. Никто не отметил его как «не моё».`}
      </p>
      <div className="grid-3 gap-14">
        <div className="stat" style={{ background: 'var(--mint)', color: '#0E2A1A', transform: 'rotate(-1.5deg)' }}><b>{Math.max(best.yes, 1)} из {best.total}</b><span>хотят сюда</span></div>
        <div className="stat" style={{ background: 'var(--sky)', color: '#0B1F35', transform: 'rotate(1deg)' }}><b>{best.place.dist || '—'}</b><span>{best.place.metro ? `м. ${best.place.metro}` : 'от отеля'}</span></div>
        <div className="stat" style={{ background: 'var(--peach)', color: '#3A2208', transform: 'rotate(-1deg)' }}><b>{best.place.price || best.place.type}</b><span>{best.place.price ? 'на человека' : 'формат'}</span></div>
      </div>
      <div className="row gap-10 wrap center-y">
        <span className="muted">Ваш ответ</span>
        {([['go', 'Иду'], ['maybe', 'Иду, если…'], ['no', 'Не смогу']] as const).map(([k, label]) => (
          <button key={k} className={`chip-toggle ${rsvp === k ? 'on-green' : ''}`} onClick={() => setRsvp(k)}>{label}</button>
        ))}
      </div>
      {rest.length > 0 && (
        <div className="col gap-10">
          <span className="caps muted">Запасные варианты</span>
          <div className="row gap-10 wrap">
            {rest.map((r) => <Sticker key={r.place.id} bg="var(--s2)" fg="var(--t1)" rot={0}>{r.place.name}</Sticker>)}
          </div>
        </div>
      )}
      <div className="cta-bottom grid-2">
        <button className="btn red" onClick={() => nav.push({ kind: 'plan', id: best.place.id })}><Icon n="cal" s={22} /> Выбрать время</button>
        <button className="btn light" onClick={() => nav.setTab('feed')}>Готово</button>
      </div>
    </div>
  )
}
