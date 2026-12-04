import { useRef, useState } from 'react'
import { Photo } from '../components/Photo'
import { Icon, type IconName } from '../components/Icon'
import { AvatarStack } from '../components/Avatar'
import { Sticker } from '../components/Sticker'
import { useBackend } from '../lib/useBackend'
import { useNav } from '../lib/nav'
import { celebrate, sound } from '../lib/feedback'
import { CATEGORY_LABEL, photoCount, placeById } from '../data/places'

// Раскрытая карточка места: из ленты (кнопка «i»), из лайков и с карты.
export function PlaceDetail({ id }: { id: string }) {
  const b = useBackend()
  const nav = useNav()
  const p = placeById(id)
  const [photo, setPhoto] = useState(0)
  const strip = useRef<HTMLDivElement>(null)
  if (!p) return null
  const r = b.myReactions()[id]
  const match = b.matches().find((m) => m.place.id === id)
  const n = photoCount(p)
  const photos = Array.from({ length: n }, (_, i) => i + 1)

  const react = (want: boolean) => {
    const m = b.react(id, want ? 'want' : 'nope')
    if (want) sound.want(); else sound.nope()
    if (m) { sound.match(); celebrate(); nav.toast(`Мэтч! ${m.friends.map((f) => f.name).join(', ')} тоже хотят сюда`) }
  }

  const routeUrl = `https://yandex.ru/maps/?rtext=~${p.ll[1]},${p.ll[0]}&rtt=mt`
  const mine = b.myReactions()
  const similar = b.places().filter((x) => x.id !== id && x.category === p.category && mine[x.id] !== 'nope').slice(0, 8)

  return (
    <div className="screen detail scroll">
      <div className="detail-hero">
        <div className="hero-strip" ref={strip} onScroll={(e) => {
          const el = e.currentTarget
          setPhoto(Math.round(el.scrollLeft / el.clientWidth))
        }}>
          {photos.map((i) => <Photo key={i} p={p} i={i} className="hero-photo" eager={i === 1} />)}
        </div>
        <div className="hero-shade" />
        {n > 1 && <div className="photo-bars top" aria-hidden="true">{photos.map((i) => <i key={i} className={i - 1 === photo ? 'on' : ''} />)}</div>}
        <button className="icon-btn glass back" aria-label="Назад" onClick={nav.back}><Icon n="back" s={24} w={2.4} /></button>
        <div className="hero-stickers">
          <Sticker bg="var(--sky)" fg="#0B1F35" rot={-3}>{p.type}</Sticker>
          {p.partner && <Sticker bg="var(--pink)" fg="#3A1210" rot={2}>Партнёр Альфы</Sticker>}
          {p.event && <Sticker bg="var(--peach)" fg="#3A2208" rot={-1}>{p.event}</Sticker>}
        </div>
      </div>

      <div className="detail-body">
        <div className="col gap-8">
          <h1 className="display-l">{p.name}</h1>
          <p className="muted row gap-8"><Icon n="pin" s={18} />{p.addr}{p.metro ? ` · м. ${p.metro}` : ''}{p.dist ? ` · ${p.dist}` : ''}</p>
        </div>

        {match ? (
          <div className="match-banner">
            <AvatarStack users={match.friends} size={48} ring="var(--mint)" />
            <div className="col">
              <b>{match.friends.map((f) => f.name).join(', ')} тоже {match.friends.length > 1 ? 'хотят' : 'хочет'} сюда</b>
              <span>Это мэтч: чужие «хочу» видны только при совпадении</span>
            </div>
          </div>
        ) : r === 'want' ? (
          <div className="note-card"><Icon n="lock" s={20} /> Пока никто из компании не отметил это место. Как только кто-то захочет сюда же, будет мэтч.</div>
        ) : null}

        <div className="detail-actions">
          {match ? (
            <button className="btn red grow" onClick={() => nav.push({ kind: 'plan', id })}><Icon n="cal" s={22} /> Позвать и выбрать вечер</button>
          ) : r !== 'want' ? (
            <>
              <button className="btn want grow" onClick={() => react(true)}><Icon n="heart" s={22} /> Хочу</button>
              {r !== 'nope' && <button className="btn nope" onClick={() => { react(false); nav.back() }}><Icon n="x" s={22} w={2.6} /> Не моё</button>}
            </>
          ) : (
            <button className="btn ghost grow" onClick={() => b.react(id, null)}>Убрать из лайков</button>
          )}
          <a className="btn light" href={routeUrl} target="_blank" rel="noreferrer"><Icon n="route" s={22} /> Маршрут</a>
        </div>

        <div className="info-list">
          {p.about && <InfoRow icon="spark" title="Что это" text={p.about} />}
          {p.hours && <InfoRow icon="clock" title={p.hours} text={p.event ? `Ближайшее: ${p.event}` : 'Часы работы'} />}
          {!p.hours && p.event && <InfoRow icon="cal" title={p.event} text="Дата и время" />}
          <InfoRow icon="wallet" title={p.price || 'Чек уточняйте на месте'} text={p.tags.join(' · ')} />
          <InfoRow icon="nfc" title="Штамп в паспорт района" text="Приходите вместе с кем-то из компании и приложите телефон к метке на входе" />
        </div>

        <button className="btn ghost" onClick={() => nav.showOnMap(id)}><Icon n="map" s={22} /> Показать на карте</button>

        {similar.length > 0 && (
          <section className="col gap-12">
            <h2 className="h2">Ещё {p.category ? CATEGORY_LABEL[p.category].toLowerCase() : 'места'} рядом</h2>
            <div className="similar-row">
              {similar.map((x) => (
                <button key={x.id} className="similar" onClick={() => nav.push({ kind: 'place', id: x.id })}>
                  <Photo p={x} className="similar-photo" />
                  {mine[x.id] === 'want' && <span className="similar-heart"><Icon n="heart" s={16} /></span>}
                  <b className="ellipsis">{x.name}</b>
                  <span className="muted ellipsis">{[x.type, x.dist].filter(Boolean).join(' · ')}</span>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}

function InfoRow({ icon, title, text }: { icon: IconName; title: string; text: string }) {
  return (
    <div className="info-row">
      <span className="info-ic"><Icon n={icon} s={20} /></span>
      <div className="col gap-2"><b>{title}</b><span className="muted">{text}</span></div>
    </div>
  )
}
