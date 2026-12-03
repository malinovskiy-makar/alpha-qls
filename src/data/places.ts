// Места в 0,5–3 км от Hilton Moscow Leningradskaya (Каланчевская, 21/40).
// Перенесено из screens_10_12/kit/data.js. Фото лежат в public/photos/<slug>/NN.jpg (в git не попадают).

export type Place = {
  id: string
  slug: string
  name: string
  type: string
  addr: string
  metro: string
  dist: string
  price: string
  hero: number
  tags: string[]
  ll: [number, number]
  partner?: boolean
  event?: string
}

export const HILTON: [number, number] = [37.6545, 55.7746]

export const PLACES: Place[] = [
  { id: 'kochegar', slug: 'kochegar', name: 'Kochegar', type: 'Гастробар', addr: 'Краснопрудная, 3–5', metro: 'Красносельская', dist: '0,4 км', price: '~2 000 ₽', hero: 1, tags: ['Гриль', 'Стол на 8', 'Музыка'], ll: [37.660335, 55.777269], partner: true },
  { id: 'katok', slug: 'katok_bauman', name: 'Каток в саду Баумана', type: 'Каток', addr: 'Старая Басманная, 15', metro: 'Бауманская', dist: '1,2 км', price: 'от 500 ₽', hero: 5, tags: ['Прокат коньков', 'Глинтвейн', 'Гирлянды'], ll: [37.659663, 55.768743], partner: true },
  { id: 'dali', slug: 'dali_picasso', name: 'Дали и Пикассо', type: 'Выставка', addr: 'Старая Басманная, 15А', metro: 'Бауманская', dist: '1,1 км', price: '1 200 ₽', hero: 3, tags: ['Оригиналы', 'Аудиогид', 'До 1,5 ч'], ll: [37.660955, 55.7658], event: 'До 31 января' },
  { id: 'surf', slug: 'surf_oasis', name: 'Surf Coffee x Oasis', type: 'Кофейня', addr: 'Орликов пер., 8', metro: 'Красные ворота', dist: '0,6 км', price: '~450 ₽', hero: 3, tags: ['Раф', 'Десерты', 'Работать с ноутом'], ll: [37.649098, 55.771441], partner: true },
  { id: 'brass', slug: 'brasserie_033', name: 'Брассери 0.33', type: 'Бар', addr: 'Орликов пер., 2/17', metro: 'Красные ворота', dist: '0,8 км', price: '~1 800 ₽', hero: 1, tags: ['Бельгийское пиво', 'Мидии', 'Терраса'], ll: [37.64679, 55.769951] },
  { id: 'sovr', slug: 'sovremennik', name: 'Современник', type: 'Театр', addr: 'Чистопрудный б-р, 19', metro: 'Чистые пруды', dist: '1,9 км', price: 'от 1 500 ₽', hero: 5, tags: ['Спектакль', '2 ч 40 мин', '16+'], ll: [37.645869, 55.761747], partner: true, event: 'Сб, 12 декабря · 19:00' },
  { id: 'winzavod', slug: 'winzavod', name: 'Винзавод', type: 'Арт', addr: '4-й Сыромятнический, 1/8', metro: 'Курская', dist: '2,2 км', price: 'Вход свободный', hero: 1, tags: ['Галереи', 'Лекции', 'Шоурумы'], ll: [37.664613, 55.755556] },
  { id: 'cofan', slug: 'cofan', name: 'Cofan', type: 'Кофейня · пекарня', addr: 'Новая Басманная, 19', metro: 'Красные ворота', dist: '1,0 км', price: '~600 ₽', hero: 3, tags: ['Выпечка', 'Завтраки', '−20% после 18:00'], ll: [37.659578, 55.769775] },
  { id: 'zhivica', slug: 'zhivica', name: 'Живица', type: 'Баня', addr: 'Новая Басманная, 16с8', metro: 'Красные ворота', dist: '1,0 км', price: 'от 2 500 ₽', hero: 1, tags: ['Сибирская баня', 'Парение', 'Чай'], ll: [37.65922, 55.76913] },
  { id: 'fillary', slug: 'fillary', name: 'Fillary', type: 'Караоке', addr: 'Садовая-Сухаревская, 2/34', metro: 'Сухаревская', dist: '2,1 км', price: '~2 500 ₽', hero: 4, tags: ['Караоке-зал', 'Кухня', 'До 6 утра'], ll: [37.621857, 55.773219], partner: true },
  { id: 'standup', slug: 'standup', name: 'Стендап клуб', type: 'Стендап', addr: 'Рождественский б-р, 10/7', metro: 'Трубная', dist: '2,4 км', price: 'от 1 000 ₽', hero: 3, tags: ['Открытый микрофон', '18+', '2 часа'], ll: [37.626213, 55.766288], event: 'Пт, 11 декабря · 20:00' },
  { id: 'tu15', slug: 'tu15', name: 'Ту-15', type: 'Боулинг', addr: 'наб. Академика Туполева, 15', metro: 'Бауманская', dist: '2,5 км', price: 'от 1 800 ₽/ч', hero: 6, tags: ['Боулинг', 'Бильярд', 'Дорожка на 6'], ll: [37.681764, 55.760918] },
  { id: 'pixel', slug: 'pixel_quest', name: 'Пиксель Квест', type: 'Квест', addr: 'Новая Басманная, 28с2', metro: 'Бауманская', dist: '1,3 км', price: 'от 1 200 ₽', hero: 6, tags: ['Игровая', '2–6 человек', '60 мин'], ll: [37.666764, 55.76908] },
]

export const photoUrl = (p: Place, i = p.hero) => `photos/${p.slug}/${String(i).padStart(2, '0')}.jpg`
export const placeById = (id: string) => PLACES.find((p) => p.id === id)
