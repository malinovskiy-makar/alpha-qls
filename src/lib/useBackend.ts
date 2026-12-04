import { useSyncExternalStore } from 'react'
import { backend } from './backend'

// Перерисовывает компонент при любом изменении данных.
let version = 0
backend.subscribe(() => { version++ })

export function useBackend() {
  useSyncExternalStore(backend.subscribe.bind(backend), () => version)
  return backend
}

/** Места, которые хочу я и хочет хотя бы один друг (свежие сверху). */
export function useMatches() {
  return useBackend().matches()
}
