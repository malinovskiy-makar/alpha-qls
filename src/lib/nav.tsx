// Простая навигация без роутера: вкладка внизу + стек экранов поверх неё.
import { createContext, useContext } from 'react'

export type Tab = 'feed' | 'likes' | 'map' | 'friends' | 'profile'
export type Route =
  | { kind: 'place'; id: string }
  | { kind: 'plan'; id: string }
  | { kind: 'friend'; id: string }
  | { kind: 'group'; id: string }
  | { kind: 'groupResult'; id: string }
  | { kind: 'pass' }
  | { kind: 'season' }
  | { kind: 'districts' }

export type Nav = {
  tab: Tab
  setTab: (t: Tab) => void
  push: (r: Route) => void
  back: () => void
  toast: (text: string) => void
  /** Открыть вкладку «Карта» и выделить место */
  showOnMap: (id: string) => void
  mapFocus: { id: string; n: number } | null
  /** Открыть «Лайки» сразу на нужной подборке (например, «Мэтчи») */
  openLikes: (f: LikesFilter) => void
  likesFilter: LikesFilter
  /** Экран «Штамп получен»: из NFC-ссылки или кнопкой на странице места */
  openStamp: (id: string, how: 'nfc' | 'card') => void
}
export type LikesFilter = 'all' | 'match' | 'soon' | 'events' | 'places' | 'visited' | `c:${string}`

export const NavContext = createContext<Nav | null>(null)
export function useNav() {
  const n = useContext(NavContext)
  if (!n) throw new Error('NavContext не подключён')
  return n
}
