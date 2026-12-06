import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Photo } from '../components/Photo'
import { Icon, type IconName } from '../components/Icon'
import { stampDate } from '../components/StampMark'
import { AvatarStack } from '../components/Avatar'
import { Sticker } from '../components/Sticker'
import { useBackend } from '../lib/useBackend'
import { useNav } from '../lib/nav'
import { celebrate, sound } from '../lib/feedback'
import { CATEGORY_LABEL, photoCount, placeById, routeUrl, yandexPlaceUrl, fromWhere } from '../data/places'
import { facets } from '../data/facets'

const WHO_LABEL = { solo: 'одному', date: 'вдвоём', group: 'компанией' } as const

// Раскрытая карточка места: из ленты (кнопка «i»), из лайков и с карты.
export function PlaceDetail({ id }: { id: string }) {
  const b = useBackend()
  const nav = useNav()
  const p = placeById(id)
  const [photo, setPhoto] = useState(0)
  const [more, setMore] = useState(false)
  if (!p) return null
  const r = b.myReactions()[id]
  const rating = b.visits()[id]
  const stamped = b.stamps().find((x) => x.id === id)
  const match = b.matches().find((m) => m.place.id === id)
  const n = photoCount(p)
  const fc = facets(p)
  const compat = b.compat(id)
  const mine = b.myReactions()
  const similar = b.places().filter((x) => x.id !== id && x.category === p.category && mine[x.id] !== 'nope').slice(0, 8)
  const who = fc.who.map((w) => WHO_LABEL[w])

  const react = (want: boolean) => {
    const m = b.react(id, want ? 'want' : 'nope')
    if (want) sound.want(); else sound.nope()
    if (m) { sound.match(); celebrate(); nav.toast(`Мэтч! ${m.friends.map((f) => f.name).join(', ')} тоже хотят сюда`) }
  }
  const copy = async () => {
    try { await navigator.clipboard.writeText(`${p.addr}, Москва`); nav.toast('Адрес скопирован') } catch { nav.toast(p.addr) }
  }
  const flip = (dir: 1 | -1) => { if (n > 1) { sound.tap(); setPhoto((i) => (i + dir + n) % n) } }

  return (
    <div className="screen detail scroll">
      <div className="detail-hero">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.div key={photo} className="hero-frame" initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
            <Photo p={p} i={((p.hero - 1 + photo) % n) + 1} className="hero-photo" eager />
          </motion.div>
        </AnimatePresence>
        <button className="hero-tap left" aria-label="Предыдущее фото" onClick={() => flip(-1)} />
        <button className="hero-tap right" aria-label="Следующее фото" onClick={() => flip(1)} />
        <div className="hero-shade" />
        {n > 1 && <div className="photo-bars top" aria-hidden="true">{Array.from({ length: n }, (_, i) => <i key={i} className={i === photo ? 'on' : ''} />)}</div>}
        <button className="icon-btn glass back" aria-label="Назад" onClick={nav.back}><Icon n="back" s={24} w={2.4} /></button>
        <div className="hero-title">
          <div className="row gap-10 wrap">
            <Sticker bg="var(--sky)" fg="#0B1F35" rot={-3}>{p.type}</Sticker>
            {p.event && <Sticker bg="var(--peach)" fg="#3A2208" rot={2}>{p.event}</Sticker>}
            {p.ad && <span className="ad-label">Реклама</span>}
          </div>
          <h1 className="detail-name">{p.name}</h1>
        </div>
      </div>

      <div className="detail-body">
        <div className="compat-row">
          <div className="compat" style={{ ['--v' as string]: `${compat * 3.6}deg` }}>
            <b>{compat}%</b>
          </div>
          <div className="col gap-2 grow">
            <b className="t-20">Совпадение с вашим вкусом</b>
            <span className="muted">Считаем по свайпам и оценкам похожих мест</span>
          </div>
        </div>

        {match ? (
          <div className="match-banner">
            <AvatarStack users={match.friends} size={48} ring="var(--mint)" />
            <div className="col">
              <b>{match.friends.map((f) => f.name).join(', ')} тоже {match.friends.length > 1 ? 'хотят' : 'хочет'} сюда</b>
              <span>Это мэтч. Чужие «хочу» видны только при совпадении</span>
            </div>
          </div>
        ) : r === 'want' ? (
          <div className="note-card"><Icon n="lock" s={20} /> Пока никто из друзей не отметил это место. Как только кто-то захочет сюда же, будет мэтч.</div>
        ) : null}

        <div className="detail-actions">
          {match ? (
            <button className="btn red grow" onClick={() => nav.push({ kind: 'plan', id })}><Icon n="cal" s={22} /> Выбрать время</button>
          ) : r !== 'want' ? (
            <>
              <button className="btn want grow" onClick={() => react(true)}><Icon n="heart" s={22} /> Хочу</button>
              {r !== 'nope' && <button className="btn nope" onClick={() => { react(false); nav.back() }}><Icon n="x" s={22} w={2.6} /> Не моё</button>}
            </>
          ) : (
            <button className="btn ghost grow" onClick={() => b.react(id, null)}>Убрать из лайков</button>
          )}
          <a className="btn light" href={routeUrl(p)} target="_blank" rel="noreferrer"><Icon n="route" s={22} /> Маршрут</a>
        </div>

        <div className="fact-grid">
          <Fact icon="clock" title={p.event ?? p.hours ?? 'Каждый день'} text={p.event ? 'Когда' : 'Часы работы'} bg="var(--lilac)" rot={-1.2} />
          <Fact icon="wallet" title={fc.budget === 0 ? 'Бесплатно' : p.price || 'Чек уточняйте'} text="На человека" bg="var(--peach)" rot={1} />
          <Fact icon="route" title={`${p.dist} ${fromWhere()}`} text={p.metro ? `Метро ${p.metro}` : 'Пешком или на такси'} bg="var(--sky)" rot={-0.8} />
          <Fact icon="friends" title={who.length ? who.join(', ').replace(/^./, (c) => c.toUpperCase()) : 'Как удобно'} text={fc.kids ? 'Можно с детьми' : 'Лучше всего'} bg="var(--mint)" rot={1.3} />
        </div>

        {p.about && (
          <section className="about-card">
            <span className="caps muted">Что это</span>
            <p className={more ? '' : 'clamp'}>{p.about}</p>
            {p.tags.length > 0 && <div className="row gap-8 wrap">{p.tags.map((t) => <span key={t} className="tag">{t}</span>)}</div>}
            {p.about.length > 120 && <button className="link-btn" onClick={() => setMore(!more)}>{more ? 'Свернуть' : 'Читать полностью'}</button>}
          </section>
        )}

        <div className="addr-card">
          <a className="addr-main" href={yandexPlaceUrl(p)} target="_blank" rel="noreferrer">
            <span className="info-ic"><Icon n="pin" s={20} /></span>
            <span className="col gap-2 grow"><b>{p.addr}</b><span className="muted">Открыть в Яндекс Картах</span></span>
          </a>
          <button className="btn ghost s" onClick={copy}>Копировать</button>
        </div>

        <section className="alfa-card">
          <div className="row between center-y">
            <span className="caps">Альфа за поход</span>
            {p.partner && <Sticker bg="var(--red)" fg="#fff" rot={2} size="s">Партнёр</Sticker>}
          </div>
          <div className="alfa-perks">
            <Perk icon="nfc" title={p.partner ? 'NFC-метка на входе' : 'Штамп по оплате картой'} text="Штамп в паспорт района" />
            <Perk icon="wallet" title={p.partner ? 'Кешбэк 7%' : 'Кешбэк 1%'} text="При оплате картой Альфы" />
            <Perk icon="flame" title="+100 опыта" text="В Alfa Pass, с Мэтч+ за поход с другом вдвое больше" />
          </div>
          {rating && <span className="muted">Вы уже были здесь и поставили {rating} из 5</span>}
          {stamped ? (
            <span className="stamp-have"><Icon n="stamp" s={22} /> Штамп уже в паспорте, {stampDate(stamped.at)}</span>
          ) : (
            <div className="col gap-8">
              <button className="btn red" onClick={() => nav.openStamp(id, p.partner ? 'nfc' : 'card')}>
                <Icon n="stamp" s={22} /> Получить штамп
              </button>
              <span className="muted center s">В жизни штамп ставится сам: NFC-метка на входе или оплата картой Альфы</span>
            </div>
          )}
        </section>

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
                  <span className="muted ellipsis">{x.type}, {x.dist}</span>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}

function Fact({ icon, title, text, bg, rot }: { icon: IconName; title: string; text: string; bg: string; rot: number }) {
  return (
    <div className="fact" style={{ background: bg, transform: `rotate(${rot}deg)` }}>
      <Icon n={icon} s={22} />
      <b>{title}</b>
      <span>{text}</span>
    </div>
  )
}

function Perk({ icon, title, text }: { icon: IconName; title: string; text: string }) {
  return (
    <div className="perk">
      <span className="perk-ic"><Icon n={icon} s={22} /></span>
      <b>{title}</b>
      <span>{text}</span>
    </div>
  )
}
