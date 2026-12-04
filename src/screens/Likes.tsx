import { useState } from 'react'
import { motion } from 'motion/react'
import { Photo } from '../components/Photo'
import { Icon } from '../components/Icon'
import { Sticker } from '../components/Sticker'
import { useBackend } from '../lib/useBackend'
import { useNav } from '../lib/nav'
import { plural } from './Feed'
import type { Place } from '../data/places'

type F = 'all' | 'match' | 'soon' | 'events' | 'places'
const ROT = [-1.2, 0.8, -0.6, 1, -1, 0.6, -0.8, 1.1, -0.5]

export function Likes() {
  const b = useBackend()
  const nav = useNav()
  const [f, setF] = useState<F>('all')
  const r = b.myReactions()
  const matches = b.matches()
  const matchBy = new Map(matches.map((m) => [m.place.id, m]))
  const wants = b.places().filter((p) => r[p.id] === 'want')
  // Мэтчи — первыми, дальше в порядке лайков
  const sorted = [...wants].sort((a, c) => (matchBy.has(c.id) ? 1 : 0) - (matchBy.has(a.id) ? 1 : 0))
  const soon = (p: Place) => p.soon || !!p.event
  const list = sorted.filter((p) =>
    f === 'all' ? true : f === 'match' ? matchBy.has(p.id) : f === 'soon' ? soon(p) : f === 'events' ? !!p.event : !p.event)

  const tabs: [F, string, number?][] = [
    ['all', 'Все', wants.length], ['match', 'Мэтчи', matches.length], ['soon', 'Скоро закончатся', wants.filter(soon).length],
    ['events', 'События'], ['places', 'Места'],
  ]

  return (
    <div className="screen scroll pad">
      <header className="row between end">
        <div className="col gap-6">
          <h1 className="h1">Лайки</h1>
          <p className="muted l">{wants.length} {plural(wants.length, 'место', 'места', 'мест')} · {matches.length} {plural(matches.length, 'мэтч', 'мэтча', 'мэтчей')} с компанией</p>
        </div>
      </header>

      <div className="chips-wrap" role="tablist">
        {tabs.map(([k, label, n]) => (
          <button key={k} role="tab" aria-selected={f === k} className={`chip-toggle ${f === k ? 'on' : ''}`} onClick={() => setF(k)}>
            {label}{n !== undefined ? ` · ${n}` : ''}
          </button>
        ))}
      </div>

      {wants.length === 0 ? (
        <div className="empty inline">
          <Sticker bg="var(--lilac)" size="l" rot={-3}>Пока пусто</Sticker>
          <p className="muted">Свайпните вправо в ленте, и место появится здесь. Если кто-то из компании хочет туда же, будет мэтч.</p>
          <button className="btn light" onClick={() => nav.setTab('feed')}>В ленту</button>
        </div>
      ) : list.length === 0 ? (
        <p className="muted">В этой подборке пока ничего.</p>
      ) : (
        <div className="likes-grid">
          {list.map((p, i) => {
            const m = matchBy.get(p.id)
            return (
              <motion.button key={p.id} layout className={`like-card ${m ? 'matched' : ''}`} style={{ rotate: m ? ROT[i % ROT.length] : 0 }}
                onClick={() => nav.push({ kind: 'place', id: p.id })} whileTap={{ scale: 0.97 }}>
                <Photo p={p} className="cover" />
                <div className="shade-bot" />
                {m ? (
                  <Sticker className="corner" bg="var(--mint)" fg="#0E2A1A" size="s" rot={-5}><Icon n="heart" s={14} />Мэтч · {m.friends.map((x) => x.name).join(', ')}</Sticker>
                ) : soon(p) ? (
                  <Sticker className="corner" bg="var(--peach)" fg="#3A2208" size="s" rot={3}><Icon n="clock" s={14} />{p.event ?? 'Скоро закончится'}</Sticker>
                ) : null}
                <div className="like-text">
                  <span className="muted-on-photo">{p.type}</span>
                  <b>{p.name}</b>
                </div>
              </motion.button>
            )
          })}
        </div>
      )}
    </div>
  )
}
