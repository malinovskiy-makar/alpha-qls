// Слой данных. Сейчас всё живёт в localStorage одного устройства (LocalBackend).
// Когда появится общий бэкенд (лайки видны между iPad, компании), пишем второй класс
// с тем же интерфейсом Backend и меняем одну строку внизу файла. Экраны трогать не нужно.

import { PLACES, placeById, type Place } from '../data/places'
import { DEMO_COMPANIES, DEMO_FRIENDS, type Company, type Friend } from '../data/people'

export type User = { id: string; name: string; color: string }
export type Reaction = 'want' | 'nope'
export type Match = { place: Place; friends: Friend[]; at: number }
export type Slot = { id: string; title: string; time: string; day: string; weekday: string; votes: string[] }
export type Plan = { placeId: string; slots: Slot[]; agreed: string | null; rsvp: 'go' | 'maybe' | 'no' | null }
export type GroupPick = { place: Place; score: number; yes: number; total: number; why: string }

export interface Backend {
  me(): User
  setName(name: string): void
  places(): Place[]
  /** Колода: ещё не оценённые места в порядке показа */
  deck(): Place[]
  friends(): Friend[]
  friend(id: string): Friend | undefined
  companies(): Company[]
  myReactions(): Record<string, Reaction>
  /** «Уже был»: оценки мест от 1 до 5 */
  visits(): Record<string, number>
  visit(placeId: string, rating: number): void
  /** Ставит реакцию. Возвращает мэтч, если он случился именно сейчас. */
  react(placeId: string, r: Reaction | null): Match | null
  /** Кто из друзей хочет место. Экраны зовут только для моих «хочу»: чужие лайки видны лишь при совпадении. */
  friendsWanting(placeId: string): Friend[]
  /** Личная оценка совместимости с местом, 0–100: по моим свайпам и оценкам похожих мест */
  compat(placeId: string): number
  matches(): Match[]
  /** Общие «хочу» со мной и процент совпадения вкусов */
  common(friendId: string): { places: Place[]; pct: number; cards: number }
  plan(placeId: string): Plan
  vote(placeId: string, slotId: string): void
  agree(placeId: string, slotId: string): void
  rsvp(placeId: string, r: Plan['rsvp']): void
  groupPick(companyId: string): GroupPick[]
  stamps(): string[]
  sound(): boolean
  setSound(on: boolean): void
  reset(): void
  subscribe(cb: () => void): () => void
}

const KEY = 'alfa-match/v2'
type Saved = {
  name: string
  reactions: Record<string, Reaction>
  matchedAt: Record<string, number>
  plans: Record<string, { mine: string[]; agreed: string | null; rsvp: Plan['rsvp'] }>
  visited: Record<string, number>
  sound: boolean
  seed: number
}

const fresh = (): Saved => ({
  name: 'Вы', reactions: {}, matchedAt: {}, plans: {}, visited: {}, sound: true,
  seed: Math.floor(Math.random() * 1e9),
})

/** Детерминированное число 0…1 из строки (FNV-1a) */
function hash01(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) }
  return ((h >>> 0) % 100000) / 100000
}

/** Хочет ли друг место. Вкус друга повышает шанс; в среднем мэтч — примерно на каждое четвёртое «хочу». */
function friendWants(f: Friend, p: Place) {
  const liked = p.category && f.likes.includes(p.category)
  return hash01(f.id + ':' + p.id) < (liked ? 0.095 : 0.016)
}

const WEEKDAY = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб']
const WEEKDAY_FULL = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота']

/** Варианты вечера считаются от сегодняшнего дня на устройстве */
function slotsFromToday(): Omit<Slot, 'votes'>[] {
  // Четыре разных дня подряд от сегодняшней даты устройства: выходные — днём, будни — вечером
  const now = new Date()
  const add = (d: number) => { const x = new Date(now); x.setDate(now.getDate() + d); return x }
  const mk = (id: string, d: Date, title: string, time: string) =>
    ({ id, title, time, day: String(d.getDate()), weekday: WEEKDAY[d.getDay()] })
  const later = (n: number) => {
    const d = add(n)
    const weekend = d.getDay() === 0 || d.getDay() === 6
    return mk(`d${n}`, d, `${WEEKDAY_FULL[d.getDay()]}, ${weekend ? 'день' : 'вечер'}`, weekend ? '12:00–16:00' : '19:00–22:00')
  }
  return [
    mk('today', now, 'Сегодня вечером', '19:00–22:00'),
    mk('tomorrow', add(1), 'Завтра вечером', '19:00–22:00'),
    later(2),
    later(3),
  ]
}

class LocalBackend implements Backend {
  private s: Saved
  private listeners = new Set<() => void>()
  private deckCache: { key: string; ids: string[] } | null = null

  constructor() {
    let s = fresh()
    try {
      const raw = localStorage.getItem(KEY)
      if (raw) s = { ...s, ...JSON.parse(raw) }
    } catch { /* пустое хранилище */ }
    this.s = s
  }

  private commit(next: Partial<Saved>) {
    this.s = { ...this.s, ...next }
    try { localStorage.setItem(KEY, JSON.stringify(this.s)) } catch { /* приватный режим */ }
    this.listeners.forEach((l) => l())
  }

  me(): User { return { id: 'me', name: this.s.name, color: '#F2F3F5' } }
  setName(name: string) { this.commit({ name: name.trim() || 'Вы' }) }
  places() { return PLACES }
  friends() { return DEMO_FRIENDS }
  friend(id: string) { return DEMO_FRIENDS.find((f) => f.id === id) }
  companies() { return DEMO_COMPANIES }
  myReactions() { return this.s.reactions }
  visits() { return this.s.visited }
  visit(placeId: string, rating: number) { this.commit({ visited: { ...this.s.visited, [placeId]: rating } }) }

  /**
   * Порядок колоды перемешан под устройство. Места, где будет мэтч, разложены равномерно:
   * после 2–4 карточек без мэтча идёт одна с мэтчем, поэтому первый мэтч — на 3–5-й карточке,
   * а дальше примерно каждое четвёртое «хочу» совпадает с кем-то из друзей.
   */
  private order(): string[] {
    const key = this.s.seed + ':' + PLACES.length
    if (this.deckCache?.key === key) return this.deckCache.ids
    const shuffled = [...PLACES]
      .map((p) => ({ id: p.id, k: hash01(this.s.seed + p.id) - (p.partner ? 0.08 : 0) }))
      .sort((a, b) => a.k - b.k)
      .map((x) => x.id)
    const hit = shuffled.filter((id) => this.friendsWanting(id).length > 0)
    const miss = shuffled.filter((id) => this.friendsWanting(id).length === 0)
    const ids: string[] = []
    while (hit.length || miss.length) {
      const gap = 2 + Math.floor(hash01(this.s.seed + ':gap:' + ids.length) * 3)
      for (let g = 0; g < gap && miss.length; g++) ids.push(miss.shift()!)
      if (hit.length) ids.push(hit.shift()!)
    }
    // Рекламные карточки встают на 3-ю, 10-ю и 18-ю позиции: на демо их видно сразу, но они не идут подряд
    const ads = ids.filter((id) => placeById(id)?.ad)
    const rest = ids.filter((id) => !placeById(id)?.ad)
    ;[2, 9, 17].forEach((pos, i) => { if (ads[i]) rest.splice(Math.min(pos, rest.length), 0, ads[i]) })
    const out = [...rest, ...ads.slice(3)]
    this.deckCache = { key, ids: out }
    return out
  }

  deck() {
    return this.order().filter((id) => !this.s.reactions[id] && !this.s.visited[id]).map((id) => placeById(id)!).filter(Boolean)
  }

  react(placeId: string, r: Reaction | null) {
    const reactions = { ...this.s.reactions }
    const matchedAt = { ...this.s.matchedAt }
    if (r) reactions[placeId] = r
    else delete reactions[placeId]
    let match: Match | null = null
    if (r === 'want') {
      const friends = this.friendsWanting(placeId)
      if (friends.length) {
        matchedAt[placeId] = Date.now()
        match = { place: placeById(placeId)!, friends, at: matchedAt[placeId] }
      }
    } else delete matchedAt[placeId]
    this.commit({ reactions, matchedAt })
    return match
  }

  friendsWanting(placeId: string) {
    const p = placeById(placeId)
    return p ? DEMO_FRIENDS.filter((f) => friendWants(f, p)) : []
  }

  compat(placeId: string) {
    const p = placeById(placeId)
    if (!p) return 0
    const seen = Object.entries(this.s.reactions).map(([id, r]) => ({ q: placeById(id), r })).filter((x) => x.q)
    const same = seen.filter((x) => x.q!.category === p.category)
    const yes = same.filter((x) => x.r === 'want').length
    const no = same.filter((x) => x.r === 'nope').length
    const rated = Object.entries(this.s.visited).map(([id, n]) => ({ q: placeById(id), n })).filter((x) => x.q?.category === p.category)
    const bonus = rated.reduce((s, x) => s + (x.n - 3) * 4, 0)
    const base = 62 + (hash01(this.s.seed + ':c:' + placeId) - 0.5) * 22
    const v = base + (yes - no * 1.4) * 7 + bonus + (p.partner ? 3 : 0)
    return Math.round(Math.min(97, Math.max(41, v)))
  }

  matches() {
    return Object.entries(this.s.matchedAt)
      .filter(([id]) => this.s.reactions[id] === 'want')
      .sort((a, b) => b[1] - a[1])
      .map(([id, at]) => ({ place: placeById(id)!, friends: this.friendsWanting(id), at }))
      .filter((m) => m.place)
  }

  common(friendId: string) {
    const f = this.friend(friendId)
    if (!f) return { places: [], pct: 0, cards: 0 }
    const mine = Object.entries(this.s.reactions)
    const places = mine.filter(([id, r]) => r === 'want' && friendWants(f, placeById(id)!)).map(([id]) => placeById(id)!)
    const cards = mine.length
    // Совпадение вкусов: доля моих «хочу» в любимых категориях друга, сглаженная к 50%
    const wants = mine.filter(([, r]) => r === 'want').map(([id]) => placeById(id)!)
    const inTaste = wants.filter((p) => p.category && f.likes.includes(p.category)).length
    const pct = Math.round(((inTaste + places.length * 2 + 2) / (wants.length + places.length * 2 + 4)) * 100)
    return { places, pct: Math.min(96, Math.max(34, pct)), cards }
  }

  plan(placeId: string): Plan {
    const saved = this.s.plans[placeId] ?? { mine: [], agreed: null, rsvp: null }
    const friends = this.friendsWanting(placeId)
    const slots = slotsFromToday().map((sl) => {
      const votes = friends.filter((f) => hash01(f.id + sl.id + placeId) < 0.55).map((f) => f.id)
      if (saved.mine.includes(sl.id)) votes.unshift('me')
      return { ...sl, votes }
    })
    return { placeId, slots, agreed: saved.agreed, rsvp: saved.rsvp }
  }

  private savePlan(placeId: string, patch: Partial<Saved['plans'][string]>) {
    const cur = this.s.plans[placeId] ?? { mine: [], agreed: null, rsvp: null }
    this.commit({ plans: { ...this.s.plans, [placeId]: { ...cur, ...patch } } })
  }

  vote(placeId: string, slotId: string) {
    const mine = this.s.plans[placeId]?.mine ?? []
    this.savePlan(placeId, { mine: mine.includes(slotId) ? mine.filter((x) => x !== slotId) : [...mine, slotId] })
  }
  agree(placeId: string, slotId: string) { this.savePlan(placeId, { agreed: slotId, rsvp: 'go' }) }
  rsvp(placeId: string, r: Plan['rsvp']) { this.savePlan(placeId, { rsvp: r }) }

  /** Выбор всей компанией: голоса участников, ничья решается вкусом компании */
  groupPick(companyId: string): GroupPick[] {
    const c = DEMO_COMPANIES.find((x) => x.id === companyId)
    if (!c) return []
    const members = c.members.map((id) => this.friend(id)!).filter(Boolean)
    const total = members.length + 1
    return PLACES.map((p) => {
      const yes = members.filter((f) => friendWants(f, p)).length + (this.s.reactions[p.id] === 'want' ? 1 : 0)
      const taste = members.filter((f) => p.category && f.likes.includes(p.category)).length
      const no = this.s.reactions[p.id] === 'nope' ? 1 : 0
      return { place: p, score: yes * 10 + taste - no * 30, yes, total, why: taste ? `ближе к вкусам ${taste} из ${members.length}` : '' }
    })
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
  }

  stamps() { return ['katok', 'kochegar', 'dali'] }
  sound() { return this.s.sound }
  setSound(on: boolean) { this.commit({ sound: on }) }
  reset() { this.deckCache = null; this.commit({ ...fresh(), name: this.s.name, sound: this.s.sound }) }

  subscribe(cb: () => void) {
    this.listeners.add(cb)
    return () => { this.listeners.delete(cb) }
  }
}

export const backend: Backend = new LocalBackend()
