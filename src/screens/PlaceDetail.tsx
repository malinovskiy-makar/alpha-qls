import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Photo } from '../components/Photo'
import { Icon, type IconName } from '../components/Icon'
import { stampDate } from '../components/StampMark'
import { AvatarStack } from '../components/Avatar'
import { useBackend } from '../lib/useBackend'
import { useNav } from '../lib/nav'
import { celebrate, sound } from '../lib/feedback'
import { CATEGORY_LABEL, photoCount, placeById, priceInfo, routeUrl, yandexPlaceUrl } from '../data/places'
import { AlfaLogo, AlfaMark, CatTag, Metro, Price } from '../components/Brand'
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
            <CatTag>{p.type}</CatTag>
            {p.event && <span className="mini-tag yellow l"><Icon n="clock" s={15} w={2.4} />{p.event}</span>}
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
          <Fact icon="clock" text={p.event ? 'Когда' : 'Часы работы'} tone="red"><b>{p.event ?? p.hours ?? 'Каждый день'}</b></Fact>
          <Fact icon="wallet" text={priceInfo(p).kind === 'level' ? 'Уровень цен' : 'Цена'} tone="yellow"><Price p={p} dark /></Fact>
          <Fact icon="route" text={p.dist ? `${p.dist} пешком или на такси` : 'Как добраться'} tone="white">{p.metro ? <Metro name={p.metro} dark /> : <b>Без метро рядом</b>}</Fact>
          <Fact icon="friends" text={fc.kids ? 'Можно с детьми' : 'Лучше всего'} tone="green"><b>{who.length ? who.join(', ').replace(/^./, (c) => c.toUpperCase()) : 'Как удобно'}</b></Fact>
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
            <span className="alfa-card-title">Альфа за поход</span>
            <AlfaLogo h={20} color="#fff" />
          </div>
          <div className="alfa-perks">
            <div className="perk">
              <span className="perk-art seal"><AlfaMark s={26} color="#fff" /></span>
              <b>{p.partner ? 'NFC-штамп' : 'Штамп'}</b><span>в паспорт знатока города</span>
            </div>
            <div className="perk">
              <span className="perk-art pct">{p.partner ? '7%' : '1%'}</span>
              <b>Кешбэк</b><span>при оплате картой Альфы</span>
            </div>
            <div className="perk">
              <span className="perk-art xp">+100</span>
              <b>Опыт в Alfa Pass</b><span>с Мэтч+ за поход с другом вдвое больше</span>
            </div>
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

function Fact({ icon, text, tone, children }: { icon: IconName; text: string; tone: 'red' | 'yellow' | 'white' | 'green'; children: React.ReactNode }) {
  return (
    <div className={`fact ${tone}`}>
      <span className="fact-ic"><Icon n={icon} s={20} /></span>
      <div className="fact-main">{children}</div>
      <span className="fact-sub">{text}</span>
    </div>
  )
}

