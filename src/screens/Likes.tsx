import { Photo } from '../components/Photo'
import { Avatar } from '../components/Avatar'
import { Icon } from '../components/Icon'
import { useBackend } from '../lib/useBackend'

export function Likes() {
  const b = useBackend()
  const mine = b.myReactions()
  const wants = b.places().filter((p) => mine[p.id] === 'want')
  return (
    <div className="screen scroll">
      <header className="top"><div className="left"><h1>Лайки</h1></div></header>
      {wants.length === 0 ? (
        <p className="muted pad">Пока пусто. Свайпните вправо то, что нравится, в ленте.</p>
      ) : (
        <div className="grid">
          {wants.map((p) => {
            const friends = b.friendsWanting(p.id)
            return (
              <article key={p.id} className={`tile ${friends.length ? 'matched' : ''}`}>
                <Photo p={p} className="tile-photo" />
                <div className="shade-bot" />
                {friends.length > 0 && (
                  <div className="tile-match"><div className="avatars sm">{friends.map((f) => <Avatar key={f.id} u={f} size={24} />)}</div>Совпадение</div>
                )}
                <div className="tile-body">
                  <h3>{p.name}</h3>
                  <p>{p.type} · {p.dist}</p>
                </div>
                <button className="tile-remove" aria-label={`Убрать ${p.name} из лайков`} onClick={() => b.react(p.id, null)}><Icon n="x" s={14} w={2.6} /></button>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
