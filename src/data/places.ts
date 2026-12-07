// Места в 0,5–3 км от Hilton Moscow Leningradskaya (Каланчевская, 21/40).
// Перенесено из screens_10_12/kit/data.js. Фото лежат в public/photos/<slug>/NN.jpg (в git не попадают).

import EXTRA from './places.extra.json'
import ABOUT from './about.json'
import { hasPhoto, photosIn } from './media'

export type Category = 'food' | 'bar' | 'coffee' | 'active' | 'culture' | 'show' | 'music' | 'market' | 'banya' | 'walk' | 'workshop' | 'karaoke' | 'other'

export type Place = {
  id: string
  slug: string
  name: string
  type: string
  category?: Category
  addr: string
  metro: string
  dist: string
  price: string
  /** Номер главного фото (01.jpg = 1) */
  hero: number
  /** Сколько всего фото в папке места */
  photos?: number
  tags: string[]
  ll: [number, number]
  partner?: boolean
  /** Для событий: дата и время строкой */
  event?: string
  hours?: string
  about?: string
  /** «Скоро закончится»: выставка или событие с ближайшим сроком */
  soon?: boolean
  /** Платный показ: на карточке пометка «Реклама» и рекламодатель */
  ad?: string
  /** Крупное событие: на карте видно издалека и рисуется крупнее */
  big?: boolean
}

export const HILTON: [number, number] = [37.6545, 55.7746]

const BASE: Place[] = [
  { id: 'kochegar', category: 'food', slug: 'kochegar', name: 'Kochegar', type: 'Гастробар', addr: 'Краснопрудная, 3–5', metro: 'Красносельская', dist: '0,4 км', price: '~2 000 ₽', hero: 1, tags: ['Гриль', 'Стол на 8', 'Музыка'], ll: [37.660335, 55.777269], partner: true },
  { id: 'katok', category: 'active', slug: 'katok_bauman', name: 'Каток в саду Баумана', type: 'Каток', addr: 'Старая Басманная, 15', metro: 'Бауманская', dist: '1,2 км', price: 'от 500 ₽', hero: 5, tags: ['Прокат коньков', 'Глинтвейн', 'Гирлянды'], ll: [37.659663, 55.768743], partner: true },
  { id: 'dali', category: 'culture', slug: 'dali_picasso', name: 'Дали и Пикассо', type: 'Выставка', addr: 'Старая Басманная, 15А', metro: 'Бауманская', dist: '1,1 км', price: '1 200 ₽', hero: 3, tags: ['Оригиналы', 'Аудиогид', 'До 1,5 ч'], ll: [37.660955, 55.7658], event: 'До 31 января' },
  { id: 'surf', category: 'coffee', slug: 'surf_oasis', name: 'Surf Coffee x Oasis', type: 'Кофейня', addr: 'Орликов пер., 8', metro: 'Красные ворота', dist: '0,6 км', price: '~450 ₽', hero: 3, tags: ['Раф', 'Десерты', 'Работать с ноутом'], ll: [37.649098, 55.771441], partner: true },
  { id: 'brass', category: 'bar', slug: 'brasserie_033', name: 'Брассери 0.33', type: 'Бар', addr: 'Орликов пер., 2/17', metro: 'Красные ворота', dist: '0,8 км', price: '~1 800 ₽', hero: 1, tags: ['Бельгийское пиво', 'Мидии', 'Терраса'], ll: [37.64679, 55.769951] },
  { id: 'sovr', category: 'show', slug: 'sovremennik', name: 'Современник', type: 'Театр', addr: 'Чистопрудный б-р, 19', metro: 'Чистые пруды', dist: '1,9 км', price: 'от 1 500 ₽', hero: 5, tags: ['Спектакль', '2 ч 40 мин', '16+'], ll: [37.645869, 55.761747], partner: true, event: 'Сб, 12 декабря, 19:00' },
  { id: 'winzavod', category: 'culture', slug: 'winzavod', name: 'Винзавод', type: 'Арт', addr: '4-й Сыромятнический, 1/8', metro: 'Курская', dist: '2,2 км', price: 'Вход свободный', hero: 1, tags: ['Галереи', 'Лекции', 'Шоурумы'], ll: [37.664613, 55.755556] },
  { id: 'cofan', category: 'coffee', slug: 'cofan', name: 'Cofan', type: 'Кофейня и пекарня', addr: 'Новая Басманная, 19', metro: 'Красные ворота', dist: '1,0 км', price: '~600 ₽', hero: 3, tags: ['Выпечка', 'Завтраки', '−20% после 18:00'], ll: [37.659578, 55.769775] },
  { id: 'zhivica', category: 'banya', slug: 'zhivica', name: 'Живица', type: 'Баня', addr: 'Новая Басманная, 16с8', metro: 'Красные ворота', dist: '1,0 км', price: 'от 2 500 ₽', hero: 1, tags: ['Сибирская баня', 'Парение', 'Чай'], ll: [37.65922, 55.76913] },
  { id: 'fillary', category: 'karaoke', slug: 'fillary', name: 'Fillary', type: 'Караоке', addr: 'Садовая-Сухаревская, 2/34', metro: 'Сухаревская', dist: '2,1 км', price: '~2 500 ₽', hero: 4, tags: ['Караоке-зал', 'Кухня', 'До 6 утра'], ll: [37.621857, 55.773219], partner: true },
  { id: 'standup', category: 'show', slug: 'standup', name: 'Стендап клуб', type: 'Стендап', addr: 'Рождественский б-р, 10/7', metro: 'Трубная', dist: '2,4 км', price: 'от 1 000 ₽', hero: 3, tags: ['Открытый микрофон', '18+', '2 часа'], ll: [37.626213, 55.766288], event: 'Пт, 11 декабря, 20:00' },
  { id: 'tu15', category: 'active', slug: 'tu15', name: 'Ту-15', type: 'Боулинг', addr: 'наб. Академика Туполева, 15', metro: 'Бауманская', dist: '2,5 км', price: 'от 1 800 ₽/ч', hero: 6, tags: ['Боулинг', 'Бильярд', 'Дорожка на 6'], ll: [37.681764, 55.760918] },
  { id: 'pixel', category: 'active', slug: 'pixel_quest', name: 'Пиксель Квест', type: 'Квест', addr: 'Новая Басманная, 28с2', metro: 'Бауманская', dist: '1,3 км', price: 'от 1 200 ₽', hero: 6, tags: ['Игровая', '2–6 человек', '60 мин'], ll: [37.666764, 55.76908] },
]

// Дополнительные места: src/data/places.extra.json (фото — в public/photos, в git не попадают).
const extra = (EXTRA as Place[]).filter((e) => !BASE.some((b) => b.id === e.id))
export const PLACES: Place[] = [...BASE, ...extra]
// Концерты и ярмарки — отдельные категории; места без категории попадают в «Другое»
PLACES.forEach((p) => {
  const t = p.type.toLowerCase()
  if (/концерт/.test(t)) p.category = 'music'
  else if (/ярмарк|маркет/.test(t) && p.category !== 'culture') p.category = 'market'
  else if (!p.category) p.category = 'other'
})

/** Расстояние по прямой от отеля Hilton Moscow Leningradskaya: на демо все стоят там, геолокация не нужна */
export function kmFromHilton(ll: [number, number]) {
  const R = 6371, rad = Math.PI / 180
  const dLat = (ll[1] - HILTON[1]) * rad, dLon = (ll[0] - HILTON[0]) * rad
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(HILTON[1] * rad) * Math.cos(ll[1] * rad) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(a))
}
export const fmtKm = (km: number) => (km < 1 ? `${Math.max(100, Math.round(km * 10) * 100)} м` : `${km.toFixed(1).replace('.', ',')} км`)
// Точка отсчёта расстояний: по умолчанию отель, в настройках можно переключить на «где я сейчас»
let ORIGIN: [number, number] = HILTON
// Расстояние всегда считаем от отеля, где проходит показ, но в интерфейсе об этом не пишем
let FROM = ''
export function kmFromOrigin(ll: [number, number]) {
  const R = 6371, rad = Math.PI / 180
  const dLat = (ll[1] - ORIGIN[1]) * rad, dLon = (ll[0] - ORIGIN[0]) * rad
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(ORIGIN[1] * rad) * Math.cos(ll[1] * rad) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(a))
}
/** «от отеля» или «от вас» — подпись к расстоянию */
export const fromWhere = () => FROM
export function setOrigin(ll: [number, number] | null) {
  ORIGIN = ll ?? HILTON
  FROM = ll ? 'от вас' : ''
  PLACES.forEach((p) => { p.dist = fmtKm(kmFromOrigin(p.ll)) })
}
setOrigin(null)

// Партнёры Альфы (кешбэк и штамп за поход), рекламные показы и крупные события. Для демо выбраны вручную.
const mark = (ids: string[], f: (p: Place) => void) => ids.forEach((id) => { const p = PLACES.find((x) => x.id === id); if (p) f(p) })
mark(['gum_katok', 'sandunovskie_bani', 'megobari', 'ges_2', 'munterra', 'simfoniya_rozhdestvenskogo_kino_na_krysh', 'katok_v_parke_gorkogo'], (p) => { p.partner = true })
mark(['la_veranda', 'gum_katok', 'fillary'], (p) => { p.ad = p.name })
mark(['simfoniya_rozhdestvenskogo_kino_na_krysh', 'zhizn_za_tsarya', 'gum_katok', 'gum_yarmarka', 'shchelkunchik_kremlin', 'shchelkunchik_mamt', 'vrubel_vmdpni', 'yarmarka_grafiki_oberton', 'vladimir_kuzmin', 'gruppa_tsvety', 'shtraus_gala', 'katok', 'dali', 'sovr'], (p) => { p.big = true })

/** Маршрут в Яндекс Картах от отеля: пешком, если близко, иначе на транспорте */
export const routeUrl = (p: Place) =>
  `https://yandex.ru/maps/?rtext=${HILTON[1]},${HILTON[0]}~${p.ll[1]},${p.ll[0]}&rtt=${kmFromHilton(p.ll) < 1.6 ? 'pd' : 'mt'}`
/** Точка места в Яндекс Картах */
export const yandexPlaceUrl = (p: Place) =>
  `https://yandex.ru/maps/?ll=${p.ll[0]},${p.ll[1]}&z=17&text=${encodeURIComponent(p.name + ', ' + p.addr + ', Москва')}`

// У базовых мест по 6 фото (у катка 8), как в папке alfa-photos
BASE.forEach((p) => { p.photos ??= p.slug === 'katok_bauman' ? 8 : 6 })
BASE.find((p) => p.id === 'dali')!.soon = true
BASE.find((p) => p.id === 'dali')!.hours = 'Ежедневно 10:00–22:00'
BASE.find((p) => p.id === 'katok')!.hours = 'Ежедневно 10:00–23:00'
BASE.find((p) => p.id === 'katok')!.about = 'Открытый каток в старом саду с гирляндами, прокатом коньков и глинтвейном у бортика.'

export const CATEGORY_LABEL: Record<Category, string> = {
  food: 'Еда', bar: 'Бары', coffee: 'Кофейни', active: 'Активное', culture: 'Выставки и музеи',
  show: 'Театр и стендап', music: 'Концерты', market: 'Ярмарки и маркеты', banya: 'Бани', walk: 'Прогулки',
  workshop: 'Мастер-классы', karaoke: 'Караоке', other: 'Другое',
}

export const photoUrl = (p: Place, i = p.hero) => `photos/${p.slug}/${String(i).padStart(2, '0')}.jpg`
export const photoCount = (p: Place) => p.photos ?? 1
/** Место можно показывать: у него есть фото (карточки без фото не показываем нигде) */
export const shown = (p: Place) => hasPhoto(p)
/** После загрузки списка медиа: число фото и главный кадр берём из реальной папки */
export function applyMedia() {
  PLACES.forEach((p) => {
    const n = photosIn(p)
    if (n == null || n === 0) return
    p.photos = n
    if (p.hero > n) p.hero = 1
  })
}
/** Штамп финала Cup Moscow 2026: открывается только по NFC-метке или QR с табличек (?stamp=cup_moscow_2026), в ленте и на карте его нет */
export const FINAL_STAMP: Place = {
  id: 'cup_moscow_2026', category: 'culture', slug: 'cup_moscow_2026', name: 'Финал Cup Moscow 2026', type: 'Финал Changellenge >> Cup Moscow',
  addr: 'Каланчевская, 21/40', metro: 'Комсомольская', dist: '0 км', price: 'Бесплатно', hero: 1, tags: ['Альфа-Банк', 'QLS'], ll: HILTON,
}
const byId = new Map<string, Place>()
export const placeById = (id: string) => {
  if (!byId.size) [...PLACES, FINAL_STAMP].forEach((p) => byId.set(p.id, p))
  return byId.get(id)
}
BASE.find((p) => p.id === 'kochegar')!.about ??= 'Гастробар с грилем и большим столом: удобно прийти компанией и взять всё на всех.'
BASE.find((p) => p.id === 'dali')!.about ??= 'Выставка работ двух главных художников XX века. Хватит полутора часов, есть аудиогид.'
BASE.find((p) => p.id === 'surf')!.about ??= 'Кофейня у Красных ворот: раф, десерты и столы, за которыми можно задержаться с ноутбуком.'
BASE.find((p) => p.id === 'brass')!.about ??= 'Бельгийская пивная: длинная карта пива, мидии и терраса в тёплый сезон.'
BASE.find((p) => p.id === 'sovr')!.about ??= 'Один из самых известных драматических театров Москвы, у Чистых прудов.'
BASE.find((p) => p.id === 'winzavod')!.about ??= 'Центр современного искусства в корпусах старого завода: галереи, лекции и шоурумы, вход свободный.'
BASE.find((p) => p.id === 'cofan')!.about ??= 'Кофейня с собственной пекарней. Хороша для завтрака или кофе после работы.'
BASE.find((p) => p.id === 'zhivica')!.about ??= 'Сибирская баня с парением и чаем: можно взять на компанию целиком.'
BASE.find((p) => p.id === 'fillary')!.about ??= 'Караоке с отдельным залом и кухней, работает до утра.'
BASE.find((p) => p.id === 'standup')!.about ??= 'Стендап-клуб: открытые микрофоны и сольные концерты комиков.'
BASE.find((p) => p.id === 'tu15')!.about ??= 'Боулинг и бильярд на набережной Яузы, дорожки на компанию до шести человек.'
BASE.find((p) => p.id === 'pixel')!.about ??= 'Квест-комнаты на 2–6 человек: час на то, чтобы выбраться вместе.'

// ---------- цена ----------
// У кафе и баров «от 1 000 ₽» читается как обещание чека, поэтому показываем уровень цен ₽–₽₽₽₽, как в картах.
// У спектаклей, выставок и активностей «от» — это самый дешёвый билет, его и пишем.
export type PriceInfo = { kind: 'none' } | { kind: 'free' } | { kind: 'ticket'; text: string } | { kind: 'level'; level: 1 | 2 | 3 | 4 }
const LEVEL_CATS: Category[] = ['food', 'bar', 'coffee', 'karaoke', 'banya']
const LEVEL_DEFAULT: Partial<Record<Category, number>> = { food: 2000, bar: 2000, coffee: 600, karaoke: 2000, banya: 2500 }
export function priceInfo(p: Place): PriceInfo {
  const raw = (p.price || '').trim()
  if (/свободн|бесплат/i.test(raw)) return { kind: 'free' }
  const nums = [...raw.replace(/\s/g, '').matchAll(/\d+/g)].map((m) => Number(m[0])).filter((x) => x >= 100)
  if (p.category && LEVEL_CATS.includes(p.category)) {
    const avg = nums.length > 1 ? (nums[0] + nums[1]) / 2 : nums[0] ?? LEVEL_DEFAULT[p.category] ?? 1500
    return { kind: 'level', level: avg < 800 ? 1 : avg < 1800 ? 2 : avg < 3500 ? 3 : 4 }
  }
  if (!nums.length) return { kind: 'none' }
  const n = nums[0].toLocaleString('ru-RU').replace(/ /g, ' ')
  const what = p.category === 'show' || p.event ? 'Билеты' : p.category === 'culture' ? 'Билет' : 'Вход'
  return { kind: 'ticket', text: `${what} от ${n} ₽` }
}

// Подробные описания мест (2–3 предложения): заменяют короткие из базы
for (const p of PLACES) { const a = (ABOUT as Record<string, string>)[p.id]; if (a) p.about = a }
