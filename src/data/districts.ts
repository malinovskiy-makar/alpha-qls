// Паспорт района: места разбиты на районы Москвы по ближайшему метро.
// Это не административные границы, а понятные гостю части города вокруг Hilton.
import { PLACES, type Place } from './places'

export type District = {
  id: string
  name: string
  /** «Свой в …»: титул за все штампы района */
  inName: string
  color: string
  ink: string
  metros: string[]
}

export const DISTRICTS: District[] = [
  { id: 'krasnoselsky', name: 'Красносельский', inName: 'в Красносельском', color: 'var(--pink)', ink: '#4A1410', metros: ['Комсомольская', 'Красносельская', 'Красные Ворота'] },
  { id: 'basmanny', name: 'Басманный', inName: 'в Басманном', color: 'var(--peach)', ink: '#3A2208', metros: ['Бауманская', 'Курская', 'Чкаловская', 'Лефортово', 'Римская', 'Электрозаводская'] },
  { id: 'chistye', name: 'Чистые пруды и Сретенка', inName: 'на Чистых прудах', color: 'var(--mint)', ink: '#0C3320', metros: ['Чистые пруды', 'Тургеневская', 'Сретенский бульвар', 'Сухаревская', 'Трубная', 'Цветной бульвар'] },
  { id: 'kitay', name: 'Китай-город', inName: 'в Китай-городе', color: 'var(--lilac)', ink: '#2A1446', metros: ['Китай-город', 'Лубянка', 'Кузнецкий Мост', 'Театральная', 'Площадь Революции', 'Охотный ряд'] },
  { id: 'tverskoy', name: 'Тверской и Арбат', inName: 'на Тверской', color: 'var(--sky)', ink: '#0B1F35', metros: ['Тверская', 'Пушкинская', 'Чеховская', 'Маяковская', 'Арбатская', 'Кропоткинская', 'Новослободская', 'Библиотека имени Ленина', 'Баррикадная', 'Белорусская'] },
  { id: 'zamoskvorechye', name: 'Замоскворечье', inName: 'в Замоскворечье', color: 'var(--lime)', ink: '#1F2A05', metros: ['Октябрьская', 'Полянка', 'Таганская', 'Марксистская', 'Новокузнецкая', 'Третьяковская', 'Парк культуры'] },
  { id: 'north', name: 'Сокольники и ВДНХ', inName: 'в Сокольниках', color: '#F2F3F5', ink: '#121213', metros: ['Сокольники', 'ВДНХ', 'Проспект Мира', 'Дмитровская', 'Марьина Роща', 'Рижская', 'Алексеевская'] },
]

const BY_METRO = new Map(DISTRICTS.flatMap((d) => d.metros.map((m) => [m, d] as const)))
// Центр района — среднее по его местам; места без известного метро относим к ближайшему центру
const known = PLACES.filter((p) => BY_METRO.has(p.metro))
const CENTER = new Map(DISTRICTS.map((d) => {
  const ps = known.filter((p) => BY_METRO.get(p.metro) === d)
  const n = ps.length || 1
  return [d.id, [ps.reduce((s, p) => s + p.ll[0], 0) / n, ps.reduce((s, p) => s + p.ll[1], 0) / n]] as const
}))

export function districtOf(p: Place): District {
  const d = BY_METRO.get(p.metro)
  if (d) return d
  let best = DISTRICTS[0], bd = Infinity
  for (const x of DISTRICTS) {
    const c = CENTER.get(x.id)!
    const dd = (c[0] - p.ll[0]) ** 2 + ((c[1] - p.ll[1]) * 1.8) ** 2
    if (dd < bd) { bd = dd; best = x }
  }
  return best
}

/** Места района, в которых можно получить штамп: партнёры и площадки событий первыми */
export function districtPlaces(id: string): Place[] {
  return PLACES.filter((p) => districtOf(p).id === id).sort((a, z) => Number(!!z.partner) - Number(!!a.partner) || Number(!!z.big) - Number(!!a.big))
}

/** Сколько штампов нужно, чтобы район считался «своим» */
export const DISTRICT_GOAL = 5
