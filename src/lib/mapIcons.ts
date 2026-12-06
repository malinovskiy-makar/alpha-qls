// Иконки карты рисуются один раз в canvas и отдаются MapLibre как картинки.
// Дальше пины рисует видеокарта вместе с картой: никаких HTML-элементов поверх WebGL.
import type { Map as MLMap } from 'maplibre-gl'
import type { Category } from '../data/places'

export const CAT_COLOR: Record<Category, string> = {
  food: '#FFCF99', bar: '#D6F09A', coffee: '#9EDFFF', active: '#A0FAC6', culture: '#DFBFFF',
  show: '#FFCAC7', music: '#FFCAC7', market: '#D6F09A', banya: '#FFCAC7', walk: '#A0FAC6', workshop: '#FFCF99', karaoke: '#DFBFFF', other: '#F2F3F5',
}

// Глифы категорий в сетке 24×24, контур 2 px — тот же язык, что у иконок интерфейса
const GLYPH: Record<Category, string> = {
  food: 'M8 3.5v6a2 2 0 0 0 4 0v-6M10 3.5v17M16.5 3.5c-1.6 1.3-2.5 3.4-2.5 6.5v3h2.5v7.5',
  bar: 'M5.5 4h13L12 12.5ZM12 12.5v6.5M8.5 20h7',
  coffee: 'M5 9.5h11v4.5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5ZM16 11h1.3a2.6 2.6 0 0 1 0 5.2H16M8.5 3.5c-.9 1.1.9 2 0 3.2M12 3.5c-.9 1.1.9 2 0 3.2',
  active: 'M13.5 3 5.5 13.5h6L10.5 21l8-10.5h-6Z',
  culture: 'M4 9.5 12 4.5l8 5M6 10.5v7.5M10 10.5v7.5M14 10.5v7.5M18 10.5v7.5M4 20.5h16',
  show: 'M4 8a2 2 0 0 0 2-2h12a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H6a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4ZM14 6.5v11',
  banya: 'M12 3.5s-6 6.4-6 10.5a6 6 0 0 0 12 0c0-4.1-6-10.5-6-10.5ZM9.5 14.5a2.5 2.5 0 0 0 2.5 2.5',
  walk: 'M12 20.5v-4.5M12 3.5 6.5 10.5h3L6 15.5h12l-3.5-5h3Z',
  workshop: 'M14 4.5l5.5 5.5-7.5 7.5L6.5 12ZM6.5 12 4 19.5l7.5-2.5',
  karaoke: 'M9.5 3.5h5v8a2.5 2.5 0 0 1-5 0ZM6 11a6 6 0 0 0 12 0M12 17v3.5M9 20.5h6',
  music: 'M9 18.5V6l10-2v12.5M9 18.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM19 16.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
  market: 'M4 9.5 5.5 4h13L20 9.5M4 9.5h16M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0M5.5 12v8h13v-8',
  other: 'M6 12h.01M12 12h.01M18 12h.01',
}

const DPR = 2 // рисуем в двойной плотности: на iPad экран Retina

function canvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w * DPR; c.height = h * DPR
  const g = c.getContext('2d')!
  g.scale(DPR, DPR)
  return { c, g }
}

function add(map: MLMap, id: string, c: HTMLCanvasElement) {
  const g = c.getContext('2d')!
  const img = g.getImageData(0, 0, c.width, c.height)
  if (map.hasImage(id)) map.updateImage(id, img)
  else map.addImage(id, img, { pixelRatio: DPR })
}

function glyph(g: CanvasRenderingContext2D, d: string, x: number, y: number, size: number, color: string, width = 2.1) {
  g.save()
  g.translate(x - size / 2, y - size / 2)
  g.scale(size / 24, size / 24)
  g.strokeStyle = color
  g.lineWidth = width
  g.lineCap = 'round'
  g.lineJoin = 'round'
  g.stroke(new Path2D(d))
  g.restore()
}

/** Пин категории: цветной круг, тёмная обводка, глиф. «-liked» — зелёное кольцо «хочу»,
 *  «-big» — крупнее и с красным кольцом Альфы: партнёры и большие события видны издалека. */
function pin(cat: Category, liked: boolean, big = false) {
  const S = big ? 60 : 44
  const { c, g } = canvas(S, S)
  const r = big ? 20 : 15
  const m = S / 2
  g.fillStyle = 'rgba(0,0,0,.45)'
  g.beginPath(); g.arc(m, m + 2.5, r + (big ? 7 : 3), 0, Math.PI * 2); g.fill()
  if (liked) { g.fillStyle = '#3CDC84'; g.beginPath(); g.arc(m, m, r + (big ? 9 : 5), 0, Math.PI * 2); g.fill() }
  if (big) { g.fillStyle = '#121213'; g.beginPath(); g.arc(m, m, r + 6, 0, Math.PI * 2); g.fill(); g.fillStyle = '#EF3124'; g.beginPath(); g.arc(m, m, r + 4.5, 0, Math.PI * 2); g.fill() }
  g.fillStyle = '#121213'
  g.beginPath(); g.arc(m, m, r + 2.5, 0, Math.PI * 2); g.fill()
  g.fillStyle = CAT_COLOR[cat]
  g.beginPath(); g.arc(m, m, r, 0, Math.PI * 2); g.fill()
  glyph(g, GLYPH[cat], m, m, big ? 22 : 17, '#141416', big ? 2.2 : 2.1)
  return c
}

/** Метро: красный круг с белой «М», как на схеме */
function metro() {
  const S = 22
  const { c, g } = canvas(S, S)
  g.fillStyle = '#121213'; g.beginPath(); g.arc(S / 2, S / 2, 10, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#EF3124'; g.beginPath(); g.arc(S / 2, S / 2, 8.5, 0, Math.PI * 2); g.fill()
  g.strokeStyle = '#fff'; g.lineWidth = 1.9; g.lineJoin = 'round'; g.lineCap = 'round'
  g.beginPath(); g.moveTo(6.6, 14.6); g.lineTo(8.4, 7.4); g.lineTo(11, 12.2); g.lineTo(13.6, 7.4); g.lineTo(15.4, 14.6); g.stroke()
  return c
}

/** Вокзал или станция МЦД: тёмный круг со светлой «Ж/д»-полосой */
function train() {
  const S = 22
  const { c, g } = canvas(S, S)
  g.fillStyle = '#121213'; g.beginPath(); g.arc(S / 2, S / 2, 10, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#5B5662'; g.beginPath(); g.arc(S / 2, S / 2, 8.5, 0, Math.PI * 2); g.fill()
  glyph(g, 'M8 4.5h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2ZM6 11h12M8.5 20l1.5-3.5M15.5 20 14 16.5', 11, 11, 12, '#fff', 2.2)
  return c
}

/** Отель — точка отсчёта всех расстояний */
function hotel() {
  const S = 40
  const { c, g } = canvas(S, S)
  g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.roundRect(5, 7.5, 30, 30, 10); g.fill()
  g.fillStyle = '#121213'; g.beginPath(); g.roundRect(4, 4, 32, 32, 11); g.fill()
  g.fillStyle = '#F2F3F5'; g.beginPath(); g.roundRect(6.5, 6.5, 27, 27, 9); g.fill()
  g.fillStyle = '#121213'
  g.save(); g.translate(20, 20); g.beginPath()
  for (let i = 0; i < 10; i++) { const a = (Math.PI / 5) * i - Math.PI / 2; const rr = i % 2 ? 3.6 : 8.4; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) }
  g.closePath(); g.fill(); g.restore()
  return c
}

/** Тёмная точка для прочих заведений города (фон, как у Яндекс Карт) */
function poiDot() {
  const S = 10
  const { c, g } = canvas(S, S)
  g.fillStyle = '#121213'; g.beginPath(); g.arc(5, 5, 4.2, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#6C6672'; g.beginPath(); g.arc(5, 5, 2.8, 0, Math.PI * 2); g.fill()
  return c
}

export function addBaseIcons(map: MLMap) {
  for (const cat of Object.keys(GLYPH) as Category[]) {
    add(map, `pin-${cat}`, pin(cat, false))
    add(map, `pin-${cat}-liked`, pin(cat, true))
    add(map, `pin-${cat}-big`, pin(cat, false, true))
    add(map, `pin-${cat}-liked-big`, pin(cat, true, true))
  }
  add(map, 'metro', metro())
  add(map, 'train', train())
  add(map, 'hotel', hotel())
  add(map, 'poi-dot', poiDot())
}

const loading = new Set<string>()

/** Большой пин выбранного места. Сразу рисуется цветным с глифом категории, а когда загрузится фото —
 *  та же картинка обновляется на фото. Размер не меняется, поэтому пин не прыгает. */
export function selPin(map: MLMap, id: string, url: string | undefined, cat: Category = 'culture') {
  const imageId = `sel-${id}`
  const S = 92, cx = S / 2, cy = S / 2, r = 38, tip = cy + r + 13
  const draw = (photo?: HTMLImageElement) => {
    const { c, g } = canvas(S, tip + 1)
    g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.arc(cx, cy + 4, r + 5, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#F2F3F5'; g.beginPath(); g.arc(cx, cy, r + 4, 0, Math.PI * 2); g.fill()
    // хвостик снизу: пин «смотрит» в точку, кончик ровно на нижнем крае картинки
    g.beginPath(); g.moveTo(cx - 9, cy + r); g.lineTo(cx, tip); g.lineTo(cx + 9, cy + r); g.fill()
    g.save(); g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.clip()
    g.fillStyle = CAT_COLOR[cat]; g.fillRect(cx - r, cy - r, 2 * r, 2 * r)
    if (photo) {
      const k = Math.max((2 * r) / photo.width, (2 * r) / photo.height)
      g.drawImage(photo, cx - (photo.width * k) / 2, cy - (photo.height * k) / 2, photo.width * k, photo.height * k)
    } else glyph(g, GLYPH[cat], cx, cy, 34, '#141416', 2)
    g.restore()
    if (photo) { g.strokeStyle = CAT_COLOR[cat]; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, r - 1.5, 0, Math.PI * 2); g.stroke() }
    add(map, imageId, c)
  }
  if (!map.hasImage(imageId)) draw()
  if (url && !loading.has(imageId) && !loading.has('ok-' + imageId)) {
    loading.add(imageId)
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => { loading.delete(imageId); loading.add('ok-' + imageId); if (map.hasImage(imageId)) draw(img) }
    img.onerror = () => loading.delete(imageId)
    img.src = url
  }
  return imageId
}
