import { Icon } from '../components/Icon'
import { useBackend } from '../lib/useBackend'

// Заглушка: список по расстоянию. Карта на MapLibre с офлайн-тайлами из screens_10_12/assets/map — отдельная задача.
export function MapScreen() {
  const b = useBackend()
  const mine = b.myReactions()
  const km = (d: string) => parseFloat(d.replace(',', '.'))
  const list = [...b.places()].sort((a, c) => km(a.dist) - km(c.dist))
  return (
    <div className="screen scroll">
      <header className="top"><div className="left"><h1>Карта</h1></div></header>
      <p className="muted pad">Рядом с Hilton Leningradskaya. Сама карта появится в следующей итерации.</p>
      <ul className="list">
        {list.map((p) => (
          <li key={p.id}>
            <span className={`dot ${mine[p.id] === 'want' ? 'want' : ''}`}><Icon n="pin" s={18} /></span>
            <div className="grow"><b>{p.name}</b><span className="muted">{p.type} · м. {p.metro}</span></div>
            <span className="muted">{p.dist}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
