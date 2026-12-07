// Паспорт знатока города: настоящие районы Москвы. Границы собраны из офлайн-тайлов карты
// (OpenStreetMap, admin_level 8, scripts в истории треда), упрощены; места относим к району по точке.
import { PLACES, shown, type Place } from './places'
import RAW from './raions.json'

export type District = {
  id: string
  name: string
  /** «Свой в …»: титул за все штампы района */
  inName: string
  color: string
  ink: string
  /** Сколько штампов нужно, чтобы район стал «своим» */
  goal: number
  ring: [number, number][]
  c: [number, number]
}

const RAIONS = RAW as { name: string; c: [number, number]; ring: [number, number][] }[]

// Предложный падеж для центральных районов; для остальных — «в районе …»
const IN: Record<string, string> = {
  'Арбат': 'на Арбате', 'Хамовники': 'в Хамовниках', 'Замоскворечье': 'в Замоскворечье', 'Якиманка': 'на Якиманке', 'Сокольники': 'в Сокольниках',
  'Лефортово': 'в Лефортове', 'Измайлово': 'в Измайлове', 'Перово': 'в Перове', 'Марьина Роща': 'в Марьиной Роще', 'Текстильщики': 'в Текстильщиках',
  'Кузьминки': 'в Кузьминках', 'Печатники': 'в Печатниках', 'Раменки': 'в Раменках', 'Сокол': 'на Соколе', 'Дорогомилово': 'в Дорогомилове',
}
const inName = (n: string) => IN[n] ?? (/(ский|ской|ный|цкий)$/.test(n) ? 'в ' + n.replace(/ий$|ой$/, 'ом').replace(/ный$/, 'ном') : `в районе ${n}`)

const PALETTE: [string, string][] = [
  ['var(--pink)', '#4A1410'], ['var(--peach)', '#3A2208'], ['var(--mint)', '#0C3320'], ['var(--lilac)', '#2A1446'],
  ['var(--sky)', '#0B1F35'], ['var(--lime)', '#1F2A05'], ['#F2F3F5', '#121213'],
]

function inside(pt: [number, number], ring: [number, number][]) {
  let ok = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j]
    if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) ok = !ok
  }
  return ok
}

const ALL: District[] = RAIONS.map((r, i) => ({
  id: r.name, name: r.name, inName: inName(r.name), color: PALETTE[i % PALETTE.length][0], ink: PALETTE[i % PALETTE.length][1], goal: 3, ring: r.ring, c: r.c,
}))

const cache = new Map<string, District>()
export function districtOf(p: Place): District {
  const hit = cache.get(p.id)
  if (hit) return hit
  let d = ALL.find((x) => inside(p.ll, x.ring))
  if (!d) { // место за пределами района из тайлов: берём ближайший центр
    let bd = Infinity
    for (const x of ALL) { const dd = (x.c[0] - p.ll[0]) ** 2 + ((x.c[1] - p.ll[1]) * 1.8) ** 2; if (dd < bd) { bd = dd; d = x } }
  }
  cache.set(p.id, d!)
  return d!
}

/** Все районы карты (для полноэкранной карты паспорта) */
export const ALL_DISTRICTS = ALL

/** Районы, где есть места приложения; цель района — не больше числа мест в нём */
export function activeDistricts(): District[] {
  const n = new Map<string, number>()
  for (const p of PLACES) if (shown(p)) { const d = districtOf(p); n.set(d.id, (n.get(d.id) ?? 0) + 1) }
  return ALL.filter((d) => n.has(d.id)).map((d) => { d.goal = Math.min(3, n.get(d.id)!); return d }).sort((a, z) => n.get(z.id)! - n.get(a.id)!)
}

/** Места района, в которых можно получить штамп: партнёры и площадки событий первыми */
export function districtPlaces(id: string): Place[] {
  return PLACES.filter((p) => shown(p) && districtOf(p).id === id).sort((a, z) => Number(!!z.partner) - Number(!!a.partner) || Number(!!z.big) - Number(!!a.big))
}

/** Сколько штампов обычно нужно, чтобы район считался «своим» (у маленьких районов меньше) */
export const DISTRICT_GOAL = 3
