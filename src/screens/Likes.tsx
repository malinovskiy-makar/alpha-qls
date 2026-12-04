import { useState } from 'react'
import { motion } from 'motion/react'
import { Photo } from '../components/Photo'
import { Icon } from '../components/Icon'
import { AvatarStack } from '../components/Avatar'
import { Sticker } from '../components/Sticker'
import { useBackend } from '../lib/useBackend'
import { useNav, type LikesFilter } from '../lib/nav'
import { plural } from './Feed'
import { placeById, type Place } from '../data/places'

const ROT = [-1.2, 0.8, -0.6, 1, -1, 0.6, -0.8, 1.1, -0.5]

export function Likes() {
  const b = useBackend()
  const nav = useNav()
  const [f, setF] = useState<LikesFilter>(nav.likesFilter)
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
  const list = f === 'visited' ? been : sorted.filter((p) =>
    f === 'all' ? true : f === 'match' ? matchBy.has(p.id) : f === 'soon' ? soon(p) : f === 'events' ? !!p.event : f === 'places' ? !p.event : inCompany(p, f.slice(2)))

  const tabs: [LikesFilter, string, number][] = [
    ['all', 'Все', wants.length], ['match', 'Мэтчи', matches.length],
    ...companies.map((c) => [`c:${c.id}`, c.name, wants.filter((p) => inCompany(p, c.id)).length] as [LikesFilter, string, number]),
    ['soon', 'Скоро закончатся', wants.filter(soon).length], ['events', 'События', wants.filter((p) => !!p.event).length],
    ['places', 'Места', wants.filter((p) => !p.event).length], ['visited', 'Уже был', been.length],
  ]

  return (
    <div className="screen scroll pad">
      <header className="page-head">
        <h1 className="h1">Лайки</h1>
        <div className="head-stats">
          <span><b>{wants.length}</b> {plural(wants.length, 'место', 'места', 'мест')} в «хочу»</span>
          <span className="green"><b>{matches.length}</b> {plural(matches.length, 'мэтч', 'мэтча', 'мэтчей')}</span>
          {been.length > 0 && <span>Были в <b>{been.length}</b> {plural(been.length, 'месте', 'местах', 'местах')}</span>}
        </div>
      </header>

      <div className="tabs-row" role="tablist">
        {tabs.map(([k, label, n]) => (
          <button key={k} role="tab" aria-selected={f === k} className={`chip-toggle ${f === k ? 'on' : ''}`} onClick={() => setF(k)}>
            {label}{n > 0 && <span className="count-bubble">{n}</span>}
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
        <p className="muted l">{f === 'match' || f.startsWith('c:') ? 'Мэтчей здесь пока нет. Они появятся, когда друзья лайкнут то же, что и вы.' : 'В этой подборке пока ничего.'}</p>
      ) : (
        <div className="likes-grid">
          {list.map((p, i) => {
            const m = matchBy.get(p.id)
            return (
              <motion.button key={p.id} layout className={`like-card ${m ? 'matched' : ''}`} style={{ rotate: m ? ROT[i % ROT.length] : 0 }}
                onClick={() => nav.push({ kind: 'place', id: p.id })} whileTap={{ scale: 0.97 }}>
                <Photo p={p} className="cover" />
                <div className="shade-bot" />
                {f === 'visited' ? (
                  <Sticker className="corner" bg="var(--lime)" fg="#1F2A05" size="s" rot={-4}><Icon n="check" s={14} w={3} />Оценка {visits[p.id]} из 5</Sticker>
                ) : m ? (
                  <span className="corner-match"><AvatarStack users={m.friends} size={30} ring="var(--mint)" />Мэтч</span>
                ) : soon(p) ? (
                  <Sticker className="corner" bg="var(--peach)" fg="#3A2208" size="s" rot={3}><Icon n="clock" s={14} />{p.event ?? 'Скоро закончится'}</Sticker>
                ) : null}
                <div className="like-text">
                  <span className="muted-on-photo">{p.type}</span>
                  <b>{p.name}</b>
                  {m && <span className="like-who">Вы и {m.friends.map((x) => x.name).join(', ')}</span>}
                </div>
              </motion.button>
            )
          })}
        </div>
      )}
    </div>
  )
}
