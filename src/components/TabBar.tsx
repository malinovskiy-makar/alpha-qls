import { Icon } from './Icon'

export type Tab = 'feed' | 'likes' | 'map' | 'friends' | 'profile'

const TABS: [Tab, string][] = [
  ['feed', 'Лента'],
  ['likes', 'Лайки'],
  ['map', 'Карта'],
  ['friends', 'Друзья'],
  ['profile', 'Профиль'],
]

export function TabBar({ tab, onTab, badge }: { tab: Tab; onTab: (t: Tab) => void; badge: number }) {
  return (
    <nav className="tabbar">
      {TABS.map(([k, label]) => (
        <button key={k} className={`tab ${k === tab ? 'on' : ''}`} onClick={() => onTab(k)}>
          <span className="ic">
            <Icon n={k} s={26} />
            {k === 'likes' && badge > 0 && <span className="badge">{badge}</span>}
          </span>
          {label}
        </button>
      ))}
    </nav>
  )
}
