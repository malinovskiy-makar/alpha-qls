import { Avatar } from '../components/Avatar'
import { useBackend, useMatches } from '../lib/useBackend'

export function Friends() {
  const b = useBackend()
  const matches = useMatches()
  return (
    <div className="screen scroll">
      <header className="top"><div className="left"><h1>Друзья</h1></div></header>
      <button className="btn primary wide" disabled title="Скоро: компании появятся вместе с бэкендом">Выбрать вместе с компанией · скоро</button>
      <ul className="list">
        {b.friends().map((f) => {
          const common = matches.filter((m) => m.friends.some((x) => x.id === f.id))
          return (
            <li key={f.id}>
              <Avatar u={f} size={44} />
              <div className="grow">
                <b>{f.name}</b>
                <span className="muted">{common.length ? `Совпадения: ${common.map((m) => m.place.name).join(', ')}` : 'Пока без совпадений'}</span>
              </div>
              {common.length > 0 && <span className="count">{common.length}</span>}
            </li>
          )
        })}
      </ul>
      <p className="muted pad small">Это демо-друзья. Настоящие появятся, когда подключим общий бэкенд.</p>
    </div>
  )
}
