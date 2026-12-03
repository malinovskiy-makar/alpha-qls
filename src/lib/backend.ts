// Слой данных. Сейчас всё живёт в localStorage одного устройства (LocalBackend).
// Когда появится общий бэкенд (лайки видны между iPad, компании), пишем второй класс
// с тем же интерфейсом Backend и меняем одну строку внизу файла. Экраны трогать не нужно.

import { PLACES, type Place } from '../data/places'
import { DEMO_FRIENDS, DEMO_WANTS } from '../data/people'

export type User = { id: string; name: string; color: string }
export type Reaction = 'want' | 'nope'

export interface Backend {
  me(): User | null
  signIn(name: string): User
  signOut(): void
  places(): Place[]
  friends(): User[]
  /** Мои реакции: placeId → want/nope */
  myReactions(): Record<string, Reaction>
  react(placeId: string, r: Reaction | null): void
  /** Кто из друзей хочет это место. Показываем только при совпадении с моим «хочу». */
  friendsWanting(placeId: string): User[]
  subscribe(cb: () => void): () => void
}

const KEY = 'alfa-match/v1'
type Saved = { me: User | null; reactions: Record<string, Reaction> }

const COLORS = ['#EF3124', '#FF8A3D', '#3DA9FF', '#B57BFF', '#2FD39A', '#FFC53D']

class LocalBackend implements Backend {
  private state: Saved
  private listeners = new Set<() => void>()

  constructor() {
    let s: Saved = { me: null, reactions: {} }
    try {
      const raw = localStorage.getItem(KEY)
      if (raw) s = JSON.parse(raw)
    } catch {
      /* пустое хранилище */
    }
    this.state = s
  }

  private commit(next: Saved) {
    this.state = next
    localStorage.setItem(KEY, JSON.stringify(next))
    this.listeners.forEach((l) => l())
  }

  me() { return this.state.me }

  signIn(name: string) {
    const me: User = { id: 'me', name: name.trim(), color: COLORS[name.length % COLORS.length] }
    this.commit({ ...this.state, me })
    return me
  }

  signOut() { this.commit({ me: null, reactions: {} }) }

  places() { return PLACES }

  friends() { return DEMO_FRIENDS }

  myReactions() { return this.state.reactions }

  react(placeId: string, r: Reaction | null) {
    const reactions = { ...this.state.reactions }
    if (r) reactions[placeId] = r
    else delete reactions[placeId]
    this.commit({ ...this.state, reactions })
  }

  friendsWanting(placeId: string) {
    return DEMO_FRIENDS.filter((f) => DEMO_WANTS[f.id]?.includes(placeId))
  }

  subscribe(cb: () => void) {
    this.listeners.add(cb)
    return () => { this.listeners.delete(cb) }
  }
}

export const backend: Backend = new LocalBackend()
