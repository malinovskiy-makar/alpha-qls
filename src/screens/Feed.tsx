import { useRef, useState } from 'react'
import { Photo } from '../components/Photo'
import { Icon } from '../components/Icon'
import { Avatar } from '../components/Avatar'
import { useBackend } from '../lib/useBackend'
import type { Place } from '../data/places'
import type { User } from '../lib/backend'

const THRESHOLD = 110 // px, после которых свайп засчитывается

export function Feed() {
  const b = useBackend()
  const reactions = b.myReactions()
  const deck = b.places().filter((p) => !reactions[p.id])
  const [match, setMatch] = useState<{ place: Place; friends: User[] } | null>(null)

  const decide = (p: Place, want: boolean) => {
    b.react(p.id, want ? 'want' : 'nope')
    if (want) {
      const friends = b.friendsWanting(p.id)
      if (friends.length) setMatch({ place: p, friends })
    }
  }

  return (
    <div className="screen feed">
      <header className="top overlay">
        <div className="left"><span className="alfa-logo" aria-hidden="true">А</span><h1>Лента</h1></div>
      </header>

      {deck.length === 0 ? (
        <div className="empty">
          <h2>Колода закончилась</h2>
          <p className="muted">Загляните в лайки: там совпадения с друзьями.</p>
          <button className="btn" onClick={() => b.places().forEach((p) => reactions[p.id] === 'nope' && b.react(p.id, null))}>
            <Icon n="reset" s={18} /> Показать пропущенные
          </button>
        </div>
      ) : (
        <div className="deck">
          {deck.slice(0, 2).reverse().map((p, i, arr) => (
            <Card key={p.id} p={p} top={i === arr.length - 1} onDecide={(want) => decide(p, want)} />
          ))}
        </div>
      )}

      {match && (
        <div className="match" role="dialog" aria-label="Совпадение" onClick={() => setMatch(null)}>
          <Photo p={match.place} className="match-photo" />
          <div className="match-body">
            <div className="avatars">{match.friends.map((f) => <Avatar key={f.id} u={f} size={44} />)}</div>
            <h2>Это мэтч!</h2>
            <p>{match.friends.map((f) => f.name).join(', ')} тоже {match.friends.length > 1 ? 'хотят' : 'хочет'} в {match.place.name}</p>
            <button className="btn primary">Отлично</button>
          </div>
        </div>
      )}
    </div>
  )
}

function Card({ p, top, onDecide }: { p: Place; top: boolean; onDecide: (want: boolean) => void }) {
  const [dx, setDx] = useState(0)
  const [leaving, setLeaving] = useState<0 | 1 | -1>(0)
  const start = useRef<number | null>(null)

  const fly = (dir: 1 | -1) => {
    setLeaving(dir)
    setTimeout(() => onDecide(dir === 1), 220)
  }

  const x = leaving ? leaving * 600 : dx
  const style = { transform: `translateX(${x}px) rotate(${x / 22}deg)`, transition: start.current === null ? 'transform .22s ease-out' : 'none' }

  return (
    <article
      className={`card ${top ? 'top' : 'under'}`}
      style={top ? style : undefined}
      onPointerDown={top ? (e) => { start.current = e.clientX; (e.target as Element).setPointerCapture?.(e.pointerId) } : undefined}
      onPointerMove={top ? (e) => { if (start.current !== null) setDx(e.clientX - start.current) } : undefined}
      onPointerUp={top ? () => { start.current = null; if (dx > THRESHOLD) fly(1); else if (dx < -THRESHOLD) fly(-1); else setDx(0) } : undefined}
      onPointerCancel={top ? () => { start.current = null; setDx(0) } : undefined}
    >
      <Photo p={p} className="card-photo" />
      <div className="shade-top" /><div className="shade-bot" />
      {top && dx > 40 && <span className="stamp want">ХОЧУ</span>}
      {top && dx < -40 && <span className="stamp nope">НЕ МОЁ</span>}
      <div className="card-head">
        <span className="chip">{p.type}{p.partner ? ' · партнёр Альфы' : ''}</span>
        <h2>{p.name}</h2>
        <p className="addr"><Icon n="pin" s={15} />{p.addr} · м. {p.metro} · {p.dist}</p>
        {p.event && <p className="when">{p.event}</p>}
      </div>
      <div className="card-foot">
        <div className="tags">{p.tags.map((t) => <span key={t} className="tag">{t}</span>)}<span className="tag">{p.price}</span></div>
        {top && (
          <div className="actions">
            <button className="round" aria-label="Не моё" onClick={() => fly(-1)}><Icon n="x" s={24} w={2.4} /></button>
            <button className="btn primary grow" onClick={() => fly(1)}><Icon n="heart" s={22} /> Хочу сюда</button>
          </div>
        )}
      </div>
    </article>
  )
}
