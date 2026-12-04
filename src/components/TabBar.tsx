import { Icon, type IconName } from './Icon'
import type { Tab } from '../lib/nav'

const TABS: [Tab, string, IconName][] = [
  ['feed', 'Лента', 'feed'],
  ['likes', 'Лайки', 'likes'],
  ['map', 'Карта', 'map'],
  ['friends', 'Друзья', 'friends'],
  ['profile', 'Профиль', 'profile'],
]

export function TabBar({ tab, onTab, badge }: { tab: Tab; onTab: (t: Tab) => void; badge: number }) {
  return (
    <nav className="tabbar" aria-label="Разделы">
      {TABS.map(([k, label, ic]) => (
        <button key={k} className={`tab ${k === tab ? 'on' : ''}`} aria-current={k === tab ? 'page' : undefined} onClick={() => onTab(k)}>
          <span className="ic">
            <Icon n={ic} s={28} />
            {k === 'likes' && badge > 0 && <span className="badge">{badge}</span>}
          </span>
          {label}
        </button>
      ))}
    </nav>
  )
}
