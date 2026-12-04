import { Icon } from '../components/Icon'
import { Photo } from '../components/Photo'
import { useBackend } from '../lib/useBackend'
import { useNav } from '../lib/nav'
import { CATEGORY_LABEL } from '../data/places'
import { DEMO_COMPANIES } from '../data/people'
import { plural } from './Feed'

export function FriendProfile({ id }: { id: string }) {
  const b = useBackend()
  const nav = useNav()
  const f = b.friend(id)
  if (!f) return null
  const c = b.common(id)
  const streak = 1 + (id.charCodeAt(0) % 4)
  const trips = 2 + (id.charCodeAt(1) % 6)
  const company = DEMO_COMPANIES.find((x) => x.members.includes(id))
  const plan = c.places[0]

  return (
    <div className="screen scroll pad">
      <button className="icon-btn" aria-label="Назад" onClick={nav.back}><Icon n="back" s={24} w={2.4} /></button>

      <div className="row gap-24 center-y">
        <span className="big-avatar" style={{ background: f.color }}>{f.name[0]}</span>
        <div className="col gap-6">
          <h1 className="display-xl">{f.name}</h1>
          <span className="muted l">В Мэтче {f.since}, район {f.area}</span>
        </div>
      </div>

      <div className="grid-3 gap-16">
        <div className="stat" style={{ background: 'var(--mint)', color: '#0E2A1A', transform: 'rotate(-2deg)' }}>
          <b>{c.pct}%</b><span>совпадение вкусов{c.cards ? ` по ${c.cards} ${plural(c.cards, 'карточке', 'карточкам', 'карточкам')}` : ''}</span>
        </div>
        <div className="stat" style={{ background: 'var(--peach)', color: '#3A2208', transform: 'rotate(1.5deg)' }}>
          <b>{streak}</b><span>{plural(streak, 'неделя', 'недели', 'недель')} подряд выбираетесь вместе</span>
        </div>
        <div className="stat" style={{ background: 'var(--sky)', color: '#0B1F35', transform: 'rotate(-1deg)' }}>
          <b>{trips}</b><span>{plural(trips, 'поход', 'похода', 'походов')} вместе за сезон</span>
        </div>
      </div>

      <p className="muted row gap-10"><Icon n="lock" s={18} /> Видны только совпадения. Остальные лайки скрыты.</p>

      <div className="row between baseline">
        <h2 className="h2">Общие «хочу»: {c.places.length}</h2>
        <span className="muted">Любит: {f.likes.map((k) => CATEGORY_LABEL[k].toLowerCase()).join(', ')}</span>
      </div>
      {c.places.length ? (
        <div className="grid-4">
          {c.places.slice(0, 8).map((p) => (
            <button key={p.id} className="mini-place" onClick={() => nav.push({ kind: 'place', id: p.id })}>
              <Photo p={p} className="mini-photo" />
              <b>{p.name}</b>
            </button>
          ))}
        </div>
      ) : (
        <div className="note-card"><Icon n="spark" s={20} /> Совпадений пока нет. Свайпайте ленту: как только вы оба захотите в одно место, оно появится здесь.</div>
      )}

      <div className="grid-2">
        <button className="btn red" onClick={() => company && nav.push({ kind: 'group', id: company.id })}><Icon n="heart" s={22} /> Выбрать вместе</button>
        <button className="btn light" disabled={!plan} onClick={() => plan && nav.push({ kind: 'plan', id: plan.id })}><Icon n="cal" s={22} /> Предложить встречу</button>
      </div>
    </div>
  )
}
