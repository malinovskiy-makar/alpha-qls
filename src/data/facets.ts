// Свойства мест для быстрых чипов и фильтров: бюджет, с кем идти, с детьми, новогоднее, когда.
// Считаются из типа, тегов, цены и описания места, а спорные случаи поправлены вручную ниже.
import { PLACES, kmFromOrigin, type Category, type Place } from './places'

export type Who = 'solo' | 'date' | 'group'
export type Facets = { budget: number; who: Who[]; kids: boolean; ny: boolean; free: boolean; days: number[] | null }

const DEFAULT_BUDGET: Record<Category, number> = {
  food: 2000, bar: 2000, coffee: 600, active: 800, culture: 700, show: 1500, music: 2000, market: 0, banya: 2500, walk: 0, workshop: 2800, karaoke: 2000, other: 1000,
}
const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря']

/** Средний чек на человека в рублях из строки цены: «~1 000–3 000 ₽» → 2 000, «от 6 000 ₽» → 6 000 */
function budgetOf(p: Place) {
  const s = (p.price || '').replace(/\s/g, '')
  if (/свободн|бесплат/i.test(p.price || '')) return 0
  const n = [...s.matchAll(/\d+/g)].map((m) => Number(m[0])).filter((x) => x >= 100)
  if (!n.length) return p.category ? DEFAULT_BUDGET[p.category] : 1500
  if (/^до/i.test(s)) return Math.round(n[0] * 0.7)
  return n.length > 1 ? Math.round((n[0] + n[1]) / 2) : n[0]
}

/** Даты события в виде «день года»: «Сб, 12 декабря, 19:00» → [день]. null — место работает каждый день. */
function daysOf(p: Place, year: number): number[] | null {
  if (!p.event || /^до\s/i.test(p.event)) return null
  const doy = (d: Date) => Math.floor((d.getTime() - new Date(year, 0, 0).getTime()) / 864e5)
  const range = p.event.match(/(\d{1,2})[–-](\d{1,2})\s+([а-яё]+)/i)
  if (range) {
    const m = MONTHS.indexOf(range[3].toLowerCase())
    if (m < 0) return null
    const out: number[] = []
    for (let d = Number(range[1]); d <= Number(range[2]); d++) out.push(doy(new Date(year, m, d)))
    return out
  }
  const one = p.event.match(/(\d{1,2})\s+([а-яё]+)/i)
  if (!one) return null
  const m = MONTHS.indexOf(one[2].toLowerCase())
  return m < 0 ? null : [doy(new Date(year, m, Number(one[1])))]
}

const text = (p: Place) => [p.name, p.type, p.tags.join(' '), p.about ?? '', p.event ?? ''].join(' ').toLowerCase()

function compute(p: Place): Facets {
  const t = text(p)
  const c = p.category
  const budget = budgetOf(p)
  const who = new Set<Who>()
  if (c && ['coffee', 'culture', 'walk', 'show', 'workshop'].includes(c)) who.add('solo')
  if (/свидан|романт|вдвоём|уютно|камерно|вино|рислинг|джаз|крыш|панорам|вид на|своды|особняк/.test(t) || (c && ['show', 'culture', 'walk', 'workshop'].includes(c)) || ((c === 'food' || c === 'bar') && budget >= 2000)) who.add('date')
  if (/компан|стол на|человек|караоке|квест|боулинг|бильярд|бан[яи]|игр|семейн|большой|до утра|до [3-6]:00|бургер|пицц/.test(t) || (c && ['active', 'karaoke', 'banya'].includes(c))) who.add('group')
  const adult = /18\+|бар|кальян|настойк|коктейл|караоке|до утра/.test(t) || (c && ['bar', 'karaoke', 'banya'].includes(c))
  const kids = !adult && (/дет|семейн|интерактив|цирк|косм|наук|каток|парк|сказ|прокат/.test(t) || (c && ['walk', 'active', 'culture'].includes(c)) === true)
  const ny = /каток|ёлк|елк|новогод|нового года|рождеств|щелкунчик|гирлянд|глинтвейн|зимн|праздник|ярмарк|вальс|штраус/.test(t)
  return { budget, who: [...who], kids, ny, free: budget === 0, days: daysOf(p, new Date().getFullYear()) }
}

const cache = new Map<string, Facets>()
export function facets(p: Place): Facets {
  let f = cache.get(p.id)
  if (!f) { f = compute(p); cache.set(p.id, f) }
  return f
}
PLACES.forEach(facets)

const today = () => { const d = new Date(); return Math.floor((d.getTime() - new Date(d.getFullYear(), 0, 0).getTime()) / 864e5) }
/** Ближайшие суббота и воскресенье (если сегодня выходной — сегодня и, возможно, завтра) */
function weekend() {
  const d = new Date(); const t = today(); const wd = d.getDay()
  if (wd === 6) return [t, t + 1]
  if (wd === 0) return [t]
  return [t + (6 - wd), t + (7 - wd)]
}

// ---------- быстрые чипы над лентой ----------
export type Quick = 'partners' | 'ny' | 'b3000' | 'date' | 'group' | 'today' | 'free' | 'near' | 'events' | 'kids'
// Подборки над лентой. Можно выбрать несколько: подборки одного смысла (с кем, когда) складываются через «или», разные — через «и»
export const QUICK: [Quick, string][] = [
  ['partners', 'Подборка партнёров Альфы'], ['ny', 'Новогоднее'], ['date', 'На свидание'], ['group', 'Большой компанией'], ['kids', 'С детьми'],
  ['today', 'Сегодня вечером'], ['events', 'События недели'], ['b3000', 'До 3 000 ₽'], ['free', 'Бесплатно'], ['near', 'Рядом'],
]
const QUICK_GROUP: Record<Quick, string> = { partners: 'partners', ny: 'ny', date: 'who', group: 'who', kids: 'who', today: 'when', events: 'when', b3000: 'money', free: 'money', near: 'near' }

// ---------- подробные фильтры ----------
export type Filters = {
  cats: Category[]
  budget: 0 | 1000 | 3000 | 5000
  who: Who | null
  kids: boolean
  when: null | 'today' | 'weekend'
  near: 0 | 1 | 3
  cashback: boolean
  quick: Quick[]
}
export const NO_FILTERS: Filters = { cats: [], budget: 0, who: null, kids: false, when: null, near: 0, cashback: false, quick: [] }
export const filtersCount = (f: Filters) =>
  f.cats.length + (f.budget ? 1 : 0) + (f.who ? 1 : 0) + (f.kids ? 1 : 0) + (f.when ? 1 : 0) + (f.near ? 1 : 0) + (f.cashback ? 1 : 0)

const onDays = (fc: Facets, days: number[]) => !fc.days || fc.days.some((d) => days.includes(d))

export function passes(p: Place, f: Filters) {
  const fc = facets(p)
  if (f.cats.length && !(p.category && f.cats.includes(p.category))) return false
  if (f.budget && fc.budget > f.budget) return false
  if (f.who && !fc.who.includes(f.who)) return false
  if (f.kids && !fc.kids) return false
  if (f.when === 'today' && !onDays(fc, [today()])) return false
  if (f.when === 'weekend' && !onDays(fc, weekend())) return false
  if (f.near && kmFromOrigin(p.ll) > f.near) return false
  if (f.cashback && !p.partner) return false
  if (!f.quick.length) return true
  // внутри группы — «или», между группами — «и»
  const groups = new Map<string, Quick[]>()
  f.quick.forEach((q) => groups.set(QUICK_GROUP[q], [...(groups.get(QUICK_GROUP[q]) ?? []), q]))
  return [...groups.values()].every((qs) => qs.some((q) => quickOk(p, fc, q)))
}

function quickOk(p: Place, fc: Facets, q: Quick) {
  switch (q) {
    case 'partners': return !!p.partner
    case 'ny': return fc.ny
    case 'b3000': return fc.budget <= 3000
    case 'date': return fc.who.includes('date')
    case 'group': return fc.who.includes('group')
    case 'today': return onDays(fc, [today()])
    case 'events': return !!fc.days && fc.days.some((d) => d >= today() && d <= today() + 7)
    case 'free': return fc.free
    case 'near': return kmFromOrigin(p.ll) <= 1.5
    case 'kids': return fc.kids
    default: return true
  }
}
