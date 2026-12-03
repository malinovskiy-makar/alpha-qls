import { Avatar } from '../components/Avatar'
import { useBackend, useMatches } from '../lib/useBackend'

export function Profile() {
  const b = useBackend()
  const me = b.me()!
  const r = Object.values(b.myReactions())
  const matches = useMatches()
  const stats: [string, number][] = [
    ['свайпов', r.length],
    ['хочу', r.filter((x) => x === 'want').length],
    ['совпадений', matches.length],
  ]
  return (
    <div className="screen scroll">
      <header className="top"><div className="left"><h1>Профиль</h1></div></header>
      <div className="profile-head"><Avatar u={me} size={72} /><h2>{me.name}</h2></div>
      <div className="stats">{stats.map(([l, v]) => <div key={l}><b>{v}</b><span className="muted">{l}</span></div>)}</div>
      <section className="passport">
        <h3>Паспорт города · зима</h3>
        <div className="stamps">{Array.from({ length: 10 }, (_, i) => <span key={i} className="stamp-slot" />)}</div>
        <p className="muted small">Штампы ставятся за визит, подтверждённый оплатой картой Альфы. В демо пока пусто.</p>
      </section>
      <button className="btn ghost wide" onClick={() => b.signOut()}>Сбросить демо</button>
    </div>
  )
}
