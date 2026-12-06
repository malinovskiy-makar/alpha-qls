// Слой данных. Сейчас всё живёт в localStorage одного устройства (LocalBackend).
// Когда появится общий бэкенд (лайки видны между iPad, компании), пишем второй класс
// с тем же интерфейсом Backend и меняем одну строку внизу файла. Экраны трогать не нужно.

import { PLACES, kmFromHilton, placeById, shown, type Category, type Place } from '../data/places'
import { facets } from '../data/facets'
import { DEMO_COMPANIES, DEMO_FRIENDS, type Company, type Friend } from '../data/people'
import { districtOf } from '../data/districts'
import { TASKS, XP, type Frame, type Fx, type Stats } from '../data/pass'

export type User = { id: string; name: string; color: string; photo?: string | null; frame?: Frame }
export type StampHow = 'nfc' | 'card'
export type Stamp = { id: string; at: number; how: StampHow; with: string[] }
export type Prefs = { frame: Frame; title: string | null; origin: 'hilton' | 'me'; push: boolean; plus: boolean; fx: Fx[] }
export type StampResult = { stamp: Stamp; fresh: boolean; xpBefore: number; xpAfter: number; gained: number }
export type Reaction = 'want' | 'nope'
export type Match = { place: Place; friends: Friend[]; at: number }
export type Slot = { id: string; title: string; time: string; day: string; weekday: string; votes: string[] }
export type Rsvp = 'go' | 'maybe' | 'no'
export type Plan = {
  placeId: string; slots: Slot[]; agreed: string | null; rsvp: Rsvp | null; cond: string | null
  /** Ответы друзей: идут, под вопросом (с условием) или не смогут */
  friends: { id: string; rsvp: Rsvp; cond?: string }[]
}
export type GroupPick = { place: Place; score: number; yes: number; total: number; why: string; who: string[] }
export type GroupTest = { budget: number; near: number; no: Category[] }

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
  /** Кто идёт: по умолчанию друзья из мэтча, для выбора компанией — вся компания */
  planFriends(placeId: string): Friend[]
  planWith(placeId: string, friendIds: string[]): void
  vote(placeId: string, slotId: string): void
  agree(placeId: string, slotId: string): void
  rsvp(placeId: string, r: Plan['rsvp'], cond?: string | null): void
  /** Своё время: через сколько дней и часть дня */
  addSlot(placeId: string, dayOffset: number, part: 'morning' | 'day' | 'evening'): void
  groupPick(companyId: string): GroupPick[]
  /** Общая колода компании: 20 карточек под ответы короткого теста */
  groupDeck(companyId: string, test: GroupTest): Place[]
  /** Итог: больше всего «да» побеждает, ничья решается вкусом компании */
  groupResult(companyId: string, deck: string[], myYes: string[]): GroupPick[]
  /** Паспорт района: штампы за походы (NFC-метка или оплата картой Альфы) */
  stamps(): Stamp[]
  addStamp(placeId: string, how: StampHow): StampResult
  /** Alfa Pass: опыт сезона и цифры, из которых он складывается */
  xp(): number
  stats(): Stats
  avatar(): string | null
  setAvatar(dataUrl: string | null): void
  prefs(): Prefs
  setPrefs(p: Partial<Prefs>): void
  sound(): boolean
  setSound(on: boolean): void
  reset(): void
  subscribe(cb: () => void): () => void
}

const KEY = 'alfa-match/v3'
type Saved = {
  name: string
  reactions: Record<string, Reaction>
  matchedAt: Record<string, number>
  plans: Record<string, SavedPlan>
  visited: Record<string, number>
  sound: boolean
  seed: number
  avatar: string | null
  stampMap: Record<string, Omit<Stamp, 'id'>>
  prefs: Prefs
  /** Кто из друзей совпал со мной на месте: фиксируется в момент мэтча */
  mf: Record<string, string[]>
}

type SavedPlan = { people?: string[]; mine: string[]; agreed: string | null; rsvp: Plan['rsvp']; cond?: string | null; custom?: { d: number; part: 'morning' | 'day' | 'evening' }[] }
const PART = { morning: ['утро', '10:00–13:00'], day: ['день', '13:00–17:00'], evening: ['вечер', '19:00–22:00'] } as const
const CONDS = ['если успею с работы', 'если будет столик', 'если недорого', 'если пойдёт кто-то ещё']

const fresh = (): Saved => ({
  name: 'Вы', reactions: {}, matchedAt: {}, plans: {}, visited: {}, sound: false, mf: {},
  seed: Math.floor(Math.random() * 1e9),
  avatar: null,
  // Демо: пара походов за первые дни сезона, чтобы паспорт не был пустым
  stampMap: {
    katok: { at: daysAgo(3), how: 'card', with: ['anya', 'yan'] },
    kochegar: { at: daysAgo(2), how: 'nfc', with: ['yan'] },
    dali: { at: daysAgo(1), how: 'card', with: [] },
  },
  prefs: { frame: 'snow', title: null, origin: 'hilton', push: true, plus: false, fx: [] },
})
function daysAgo(n: number) { const d = new Date(); d.setDate(d.getDate() - n); d.setHours(19, 30, 0, 0); return d.getTime() }

/** Детерминированное число 0…1 из строки (FNV-1a) */
function hash01(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) }
  return ((h >>> 0) % 100000) / 100000
}

/** Нравится ли место другу по вкусу (для компаний и процента совпадения; мэтчи считаются отдельно) */
function friendWants(f: Friend, p: Place) {
  const liked = p.category && f.likes.includes(p.category)
  return hash01(f.id + ':' + p.id) < (liked ? 0.095 : 0.016)
}

/**
 * Мэтч бывает редко, как в жизни: примерно 2 на 20 свайпов.
 * Первый гарантирован на 3-м «хочу», чтобы на показе его увидели за минуту; второй — на 9-м, дальше каждое 8-е.
 */
const isMatchWant = (n: number) => n === 3 || n === 9 || (n > 9 && (n - 9) % 8 === 0)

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
      if (raw) { const o = JSON.parse(raw); s = { ...s, ...o, mf: o.mf ?? {}, prefs: { ...s.prefs, ...(o.prefs ?? {}) } } }
    } catch { /* пустое хранилище */ }
    this.s = s
  }

  private commit(next: Partial<Saved>) {
    this.s = { ...this.s, ...next }
    try { localStorage.setItem(KEY, JSON.stringify(this.s)) } catch { /* приватный режим */ }
    this.listeners.forEach((l) => l())
  }

  me(): User { return { id: 'me', name: this.s.name, color: '#F2F3F5', photo: this.s.avatar, frame: this.s.prefs.frame } }
  setName(name: string) { this.commit({ name: name.trim() || 'Вы' }) }
  places() { return PLACES.filter(shown) }
  friends() { return DEMO_FRIENDS }
  friend(id: string) { return DEMO_FRIENDS.find((f) => f.id === id) }
  companies() { return DEMO_COMPANIES }
  myReactions() { return this.s.reactions }
  visits() { return this.s.visited }
  visit(placeId: string, rating: number) { this.commit({ visited: { ...this.s.visited, [placeId]: rating } }) }

  /** Порядок колоды перемешан под устройство; партнёры Альфы чуть ближе к началу, реклама на 3-й, 10-й и 18-й позициях */
  private order(): string[] {
    const key = this.s.seed + ':' + PLACES.length
    if (this.deckCache?.key === key) return this.deckCache.ids
    const ids = [...PLACES]
      .map((p) => ({ id: p.id, k: hash01(this.s.seed + p.id) - (p.partner ? 0.08 : 0) - (p.big ? 0.05 : 0) }))
      .sort((a, b) => a.k - b.k)
      .map((x) => x.id)
    const ads = ids.filter((id) => placeById(id)?.ad)
    const rest = ids.filter((id) => !placeById(id)?.ad)
    ;[2, 9, 17].forEach((pos, i) => { if (ads[i]) rest.splice(Math.min(pos, rest.length), 0, ads[i]) })
    const out = [...rest, ...ads.slice(3)]
    this.deckCache = { key, ids: out }
    return out
  }

  deck() {
    return this.order().filter((id) => !this.s.reactions[id] && !this.s.visited[id]).map((id) => placeById(id)!).filter((p) => p && shown(p))
  }

  react(placeId: string, r: Reaction | null) {
    const reactions = { ...this.s.reactions }
    const matchedAt = { ...this.s.matchedAt }
    if (r) reactions[placeId] = r
    else delete reactions[placeId]
    const mf = { ...this.s.mf }
    let match: Match | null = null
    const p = placeById(placeId)
    if (r === 'want' && p && !mf[placeId] && this.s.reactions[placeId] !== 'want') {
      const n = Object.values(reactions).filter((x) => x === 'want').length
      if (isMatchWant(n)) {
        // С кем совпало: один-два друга, кому место ближе по вкусу
        const byTaste = [...DEMO_FRIENDS].sort((a, z) =>
          Number(!!(p.category && z.likes.includes(p.category))) - Number(!!(p.category && a.likes.includes(p.category))) + (hash01(a.id + placeId) - hash01(z.id + placeId)) * 0.9)
        const k = hash01(this.s.seed + ':k:' + placeId) < 0.45 ? 2 : 1
        mf[placeId] = byTaste.slice(0, k).map((f) => f.id)
      }
    }
    if (r === 'want' && mf[placeId]) {
      matchedAt[placeId] ??= Date.now()
      if (this.s.reactions[placeId] !== 'want') match = { place: p!, friends: mf[placeId].map((id) => this.friend(id)!).filter(Boolean), at: matchedAt[placeId] }
    } else if (r !== 'want') delete matchedAt[placeId]
    this.commit({ reactions, matchedAt, mf })
    return match
  }

  friendsWanting(placeId: string) {
    return (this.s.mf[placeId] ?? []).map((id) => this.friend(id)!).filter(Boolean)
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
    const places = mine.filter(([id, r]) => r === 'want' && (this.s.mf[id] ?? []).includes(f.id)).map(([id]) => placeById(id)!).filter(Boolean)
    const cards = mine.length
    // Совпадение вкусов: доля моих «хочу» в любимых категориях друга, сглаженная к 50%
    const wants = mine.filter(([, r]) => r === 'want').map(([id]) => placeById(id)!)
    const inTaste = wants.filter((p) => p.category && f.likes.includes(p.category)).length
    const pct = Math.round(((inTaste + places.length * 2 + 2) / (wants.length + places.length * 2 + 4)) * 100)
    // Пока свайпов мало, опираемся на анкету друга: стартовое совпадение 52–86%
    const prior = 52 + Math.round(hash01(this.s.seed + ':f:' + friendId) * 34)
    const k = Math.min(1, wants.length / 8)
    return { places, pct: Math.min(96, Math.max(34, Math.round(prior * (1 - k) + pct * k))), cards }
  }

  planFriends(placeId: string): Friend[] {
    const ids = this.s.plans[placeId]?.people
    return ids?.length ? ids.map((id) => this.friend(id)!).filter(Boolean) : this.friendsWanting(placeId)
  }

  planWith(placeId: string, friendIds: string[]) {
    const saved: SavedPlan = this.s.plans[placeId] ?? { mine: [], agreed: null, rsvp: null }
    this.commit({ plans: { ...this.s.plans, [placeId]: { ...saved, people: friendIds } } })
  }

  plan(placeId: string): Plan {
    const saved: SavedPlan = this.s.plans[placeId] ?? { mine: [], agreed: null, rsvp: null }
    const friends = this.planFriends(placeId)
    const now = new Date()
    const custom = (saved.custom ?? []).map(({ d, part }) => {
      const x = new Date(now); x.setDate(now.getDate() + d)
      return { id: `c${d}${part}`, title: `${d === 0 ? 'Сегодня' : d === 1 ? 'Завтра' : WEEKDAY_FULL[x.getDay()]}, ${PART[part][0]}`, time: PART[part][1], day: String(x.getDate()), weekday: WEEKDAY[x.getDay()] }
    })
    const slots = [...slotsFromToday(), ...custom].map((sl) => {
      const votes = friends.filter((f) => hash01(f.id + sl.id + placeId) < 0.55).map((f) => f.id)
      if (saved.mine.includes(sl.id)) votes.unshift('me')
      return { ...sl, votes }
    })
    const fr = friends.map((f) => {
      const h = hash01(f.id + ':rsvp:' + placeId)
      return h < 0.62 ? { id: f.id, rsvp: 'go' as Rsvp } : h < 0.88 ? { id: f.id, rsvp: 'maybe' as Rsvp, cond: CONDS[Math.floor(h * 100) % CONDS.length] } : { id: f.id, rsvp: 'no' as Rsvp }
    })
    return { placeId, slots, agreed: saved.agreed, rsvp: saved.rsvp, cond: saved.cond ?? null, friends: fr }
  }

  private savePlan(placeId: string, patch: Partial<SavedPlan>) {
    const cur = this.s.plans[placeId] ?? { mine: [], agreed: null, rsvp: null }
    this.commit({ plans: { ...this.s.plans, [placeId]: { ...cur, ...patch } } })
  }

  vote(placeId: string, slotId: string) {
    const mine = this.s.plans[placeId]?.mine ?? []
    this.savePlan(placeId, { mine: mine.includes(slotId) ? mine.filter((x) => x !== slotId) : [...mine, slotId] })
  }
  agree(placeId: string, slotId: string) { this.savePlan(placeId, { agreed: slotId, rsvp: 'go' }) }
  rsvp(placeId: string, r: Plan['rsvp'], cond: string | null = null) {
    // «Не смогу» снимает мои голоса за время: так друзья видят честную картину
    this.savePlan(placeId, r === 'no' ? { rsvp: r, cond: null, mine: [] } : { rsvp: r, cond: r === 'maybe' ? cond : null })
  }
  addSlot(placeId: string, d: number, part: 'morning' | 'day' | 'evening') {
    const cur = this.s.plans[placeId]?.custom ?? []
    const id = `c${d}${part}`
    if (cur.some((c) => `c${c.d}${c.part}` === id)) return
    const mine = this.s.plans[placeId]?.mine ?? []
    this.savePlan(placeId, { custom: [...cur, { d, part }], mine: [...mine, id], rsvp: this.s.plans[placeId]?.rsvp === 'no' ? 'go' : this.s.plans[placeId]?.rsvp ?? null })
  }

  /** Выбор всей компанией: голоса участников, ничья решается вкусом компании */
  groupPick(companyId: string): GroupPick[] {
    const c = DEMO_COMPANIES.find((x) => x.id === companyId)
    if (!c) return []
    const members = c.members.map((id) => this.friend(id)!).filter(Boolean)
    const total = members.length + 1
    return PLACES.filter(shown).map((p) => {
      const yes = members.filter((f) => friendWants(f, p)).length + (this.s.reactions[p.id] === 'want' ? 1 : 0)
      const taste = members.filter((f) => p.category && f.likes.includes(p.category)).length
      const no = this.s.reactions[p.id] === 'nope' ? 1 : 0
      return { place: p, score: yes * 10 + taste - no * 30, yes, total, who: [], why: taste ? `ближе к вкусам ${taste} из ${members.length}` : '' }
    })
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
  }

  groupDeck(companyId: string, t: GroupTest) {
    const c = DEMO_COMPANIES.find((x) => x.id === companyId)
    const members = (c?.members ?? []).map((id) => this.friend(id)!).filter(Boolean)
    const ok = PLACES.filter((p) => shown(p) && (!t.budget || facets(p).budget <= t.budget) && (!t.near || kmFromHilton(p.ll) <= t.near) && !(p.category && t.no.includes(p.category)))
    // Сначала места, которые нравятся хотя бы двоим, чтобы итог был интересным, потом остальные; порядок стабильный для компании
    const pop = (p: Place) => members.filter((f) => friendWants(f, p) || (p.category && f.likes.includes(p.category))).length
    return [...ok].sort((a, z) => pop(z) - pop(a) + (hash01(companyId + a.id) - hash01(companyId + z.id)) * 2).slice(0, 20)
      .sort((a, z) => hash01(companyId + ':o:' + a.id) - hash01(companyId + ':o:' + z.id))
  }

  groupResult(companyId: string, deck: string[], myYes: string[]): GroupPick[] {
    const c = DEMO_COMPANIES.find((x) => x.id === companyId)
    const members = (c?.members ?? []).map((id) => this.friend(id)!).filter(Boolean)
    const total = members.length + 1
    return deck.map((id) => placeById(id)!).filter(Boolean).map((p) => {
      const who = members.filter((f) => friendWants(f, p) || (p.category && f.likes.includes(p.category) && hash01(f.id + 'g' + p.id) < 0.6)).map((f) => f.id)
      if (myYes.includes(p.id)) who.unshift('me')
      const taste = members.filter((f) => p.category && f.likes.includes(p.category)).length
      return { place: p, score: who.length * 10 + taste, yes: who.length, total, who, why: taste ? `ближе к вкусам ${taste} из ${members.length}` : '' }
    }).sort((a, z) => z.score - a.score).slice(0, 4)
  }

  stamps(): Stamp[] {
    return Object.entries(this.s.stampMap).map(([id, v]) => ({ id, ...v })).filter((x) => placeById(x.id)).sort((a, z) => a.at - z.at)
  }

  addStamp(placeId: string, how: StampHow): StampResult {
    const xpBefore = this.xp()
    const had = this.s.stampMap[placeId]
    if (had) return { stamp: { id: placeId, ...had }, fresh: false, xpBefore, xpAfter: xpBefore, gained: 0 }
    // Кто был рядом: друзья, у которых это место в мэтче со мной
    const withF = this.friendsWanting(placeId).map((f) => f.id)
    const rec = { at: Date.now(), how, with: withF }
    this.commit({ stampMap: { ...this.s.stampMap, [placeId]: rec } })
    const xpAfter = this.xp()
    return { stamp: { id: placeId, ...rec }, fresh: true, xpBefore, xpAfter, gained: xpAfter - xpBefore }
  }

  stats(): Stats {
    const st = this.stamps()
    const places = st.map((x) => placeById(x.id)!)
    return {
      stamps: st.length,
      partnerStamps: places.filter((p) => p.partner).length,
      districts: new Set(places.map((p) => districtOf(p).id)).size,
      matches: this.matches().length,
      visits: Object.keys(this.s.visited).length,
      wants: Object.values(this.s.reactions).filter((r) => r === 'want').length,
      withCompany: st.filter((x) => x.id === 'gum_katok' && x.with.length >= 2).length,
    }
  }

  xp() {
    const s = this.stats()
    const friendStamps = this.stamps().filter((x) => x.with.length).length
    const base = s.stamps * XP.stamp + (this.s.prefs.plus ? friendStamps * XP.stamp : 0) + s.matches * XP.match + s.visits * XP.visit + s.wants * XP.want
    return base + TASKS.filter((t) => t.of(s) >= t.goal).reduce((a, t) => a + t.xp, 0)
  }

  avatar() { return this.s.avatar }
  setAvatar(dataUrl: string | null) { this.commit({ avatar: dataUrl }) }
  prefs() { return this.s.prefs }
  setPrefs(p: Partial<Prefs>) { this.commit({ prefs: { ...this.s.prefs, ...p } }) }
  sound() { return this.s.sound }
  setSound(on: boolean) { this.commit({ sound: on }) }
  reset() { this.deckCache = null; this.commit({ ...fresh(), name: this.s.name, sound: this.s.sound, avatar: this.s.avatar, prefs: this.s.prefs }) }

  subscribe(cb: () => void) {
    this.listeners.add(cb)
    return () => { this.listeners.delete(cb) }
  }
}

export const backend: Backend = new LocalBackend()
