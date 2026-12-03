import { useSyncExternalStore } from 'react'
import { backend } from './backend'

// Перерисовывает компонент при любом изменении данных.
let version = 0
backend.subscribe(() => { version++ })

export function useBackend() {
  useSyncExternalStore(backend.subscribe.bind(backend), () => version)
  return backend
}

/** Места, которые хочу я и хочет хотя бы один друг. */
export function useMatches() {
  const b = useBackend()
  const mine = b.myReactions()
  return b
    .places()
    .filter((p) => mine[p.id] === 'want')
    .map((p) => ({ place: p, friends: b.friendsWanting(p.id) }))
    .filter((m) => m.friends.length > 0)
}
