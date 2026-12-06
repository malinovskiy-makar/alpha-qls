import { useState } from 'react'
import { motion } from 'motion/react'
import { Photo } from '../components/Photo'
import { Icon, type IconName } from '../components/Icon'
import { AvatarStack } from '../components/Avatar'
import { Sticker } from '../components/Sticker'
import { CatTag, ScreenHead } from '../components/Brand'
import { useBackend } from '../lib/useBackend'
import { useNav, type LikesFilter } from '../lib/nav'
import { placeById, type Place } from '../data/places'
import { metroLines } from '../data/metro'

/** Лайки как на слайде 10: сетка фото, красная категория, срок, кто из друзей тоже хочет */
export function Likes() {
  const b = useBackend()
  const nav = useNav()
  const [f, setF] = useState<LikesFilter>(nav.likesFilter)
  const [q, setQ] = useState<string | null>(null)
  const r = b.myReactions()
  const visits = b.visits()
  const matches = b.matches()
  const matchBy = new Map(matches.map((m) => [m.place.id, m]))
  const wants = b.places().filter((p) => r[p.id] === 'want')
  const been = Object.keys(visits).map((id) => placeById(id)!).filter(Boolean)
  const companies = b.companies()
  // Мэтчи первыми, дальше в порядке лайков
  const sorted = [...wants].sort((a, c) => (matchBy.has(c.id) ? 1 : 0) - (matchBy.has(a.id) ? 1 : 0))
  const soon = (p: Place) => p.soon || !!p.event
  const inCompany = (p: Place, cid: string) => {
    const c = companies.find((x) => x.id === cid)
    return !!c && (matchBy.get(p.id)?.friends.some((fr) => c.members.includes(fr.id)) ?? false)
  }
  const byTab = f === 'visited' ? been : sorted.filter((p) =>
    f === 'all' ? true : f === 'match' ? matchBy.has(p.id) : f === 'soon' ? soon(p) : f === 'events' ? !!p.event : f === 'places' ? !p.event : inCompany(p, f.slice(2)))
  const needle = (q ?? '').trim().toLowerCase()
  const list = needle ? byTab.filter((p) => `${p.name} ${p.type} ${p.metro}`.toLowerCase().includes(needle)) : byTab

  const tabs: [LikesFilter, string, number, IconName?][] = [
    ['all', 'Все', wants.length],
    ['match', 'С друзьями', matches.length, 'friends'],
    ['soon', 'Скоро закончится', wants.filter(soon).length, 'clock'],
    ...companies.map((c) => [`c:${c.id}`, c.name, wants.filter((p) => inCompany(p, c.id)).length] as [LikesFilter, string, number]),
    ['events', 'События', wants.filter((p) => !!p.event).length],
    ['places', 'Места', wants.filter((p) => !p.event).length],
    ['visited', 'Уже был', been.length, 'check'],
  ]

  return (
    <div className="screen scroll pad likes-screen">
      <ScreenHead title="Лайки">
        <button className={`icon-btn ${q !== null ? 'on' : ''}`} aria-label="Поиск" onClick={() => setQ(q === null ? '' : null)}><Icon n="search" s={22} /></button>
      </ScreenHead>
      {q !== null && (
        <label className="likes-search">
          <Icon n="search" s={20} />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Название, тип или метро" aria-label="Поиск в лайках" />
          {q && <button className="link-btn" onClick={() => setQ('')} aria-label="Очистить"><Icon n="x" s={18} /></button>}
        </label>
      )}

      <div className="tabs-row" role="tablist">
        {tabs.map(([k, label, n, ic]) => (
          <button key={k} role="tab" aria-selected={f === k} className={`chip-toggle ${f === k ? 'on' : ''}`} onClick={() => setF(k)}>
            {ic && <Icon n={ic} s={17} />}{label}{n > 0 && <span className="count-num">{n}</span>}
          </button>
        ))}
      </div>

      {wants.length === 0 && f !== 'visited' ? (
        <div className="empty inline">
          <Sticker bg="var(--lilac)" size="l" rot={-3}>Пока пусто</Sticker>
          <p className="muted">Свайпните вправо в ленте, и место появится здесь. Если друг хочет туда же, будет мэтч.</p>
          <button className="btn light" onClick={() => nav.setTab('feed')}>В ленту</button>
        </div>
      ) : list.length === 0 ? (
        <p className="muted l">{needle ? 'Ничего не нашлось.' : f === 'match' || f.startsWith('c:') ? 'Мэтчей здесь пока нет. Они появятся, когда друзья лайкнут то же, что и вы.' : 'В этой подборке пока ничего.'}</p>
      ) : (
        <div className="likes-grid">
          {list.map((p) => {
            const m = matchBy.get(p.id)
            const line = m ? m.friends : null
            const when = p.event ?? (p.soon ? 'Скоро закончится' : null)
            return (
              <motion.button key={p.id} layout className="like-card" onClick={() => nav.push({ kind: 'place', id: p.id })} whileTap={{ scale: 0.97 }}>
                <Photo p={p} className="cover" />
                <div className="shade-top" />
                <div className="shade-bot" />
                <div className="like-tags">
                  <CatTag small>{p.type}</CatTag>
                  {visits[p.id] ? <span className="mini-tag been"><Icon n="check" s={13} w={3} />Был</span>
                    : when ? <span className={`mini-tag ${p.event ? 'yellow' : 'white'}`}><Icon n="clock" s={13} w={2.4} />{short(when)}</span> : null}
                </div>
                <div className="like-text">
                  <b>{p.name}</b>
                  <span className="like-sub">
                    {p.event ? <><Icon n="cal" s={14} />{p.event}</> : <>{metroLines(p.metro).length > 0 && <i className="m-mini">М</i>}{[p.dist, p.metro].filter(Boolean).join(' · ')}</>}
                  </span>
                  {line && (
                    <span className="like-who">
                      <AvatarStack users={line.slice(0, 3)} size={26} ring="#1a1a1c" />
                      {line.length === 1 ? `${line[0].name} тоже хочет` : line.length === 2 ? `${line[0].name} и ${line[1].name}` : `${line[0].name} +${line.length - 1}`}
                      <Icon n="heart" s={14} />
                    </span>
                  )}
                </div>
              </motion.button>
            )
          })}
        </div>
      )}
    </div>
  )
}

/** «Сб, 12 декабря, 19:00» → «12 дек», «до 31 января» → «до 31 янв» */
function short(s: string) {
  const m = s.match(/(\d{1,2})\s+([а-яё]+)/i)
  if (!m) return s.replace(/,.*$/, '')
  return `${/^до\s/i.test(s) ? 'до ' : ''}${m[1]} ${m[2].slice(0, 3)}`
}
