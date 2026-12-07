// Скачивает фото для новых мест из Википедии (поле wiki в src/data/places.extra.json) в public/photos/<slug>/01.jpg…
// Нужен интернет. Места, у которых папка с фото уже есть, пропускает. Фото в git не попадают (public/photos в .gitignore).
// Запуск: npm run photos
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const UA = { 'User-Agent': 'AlfaMatchDemo/1.0 (https://alfa-match-qls.netlify.app/; student case demo, one-time photo download)', 'Api-User-Agent': 'AlfaMatchDemo/1.0 (https://alfa-match-qls.netlify.app/)' }
const API = 'https://ru.wikipedia.org/w/api.php'
const SKIP = /logo|map|plan|схем|карт|герб|flag|coat|locator|icon|signature|подпись|\.svg|\.png|\.gif|\.tif/i
const MAX = 4

const places = JSON.parse(readFileSync(join(process.cwd(), 'src/data/places.extra.json'), 'utf8')).filter((p) => p.wiki)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
// Википедия отвечает 429, если качать быстро: ждём и пробуем снова, до 6 раз
async function grab(u) {
  for (let i = 0; i < 6; i++) {
    const r = await fetch(u, { headers: UA })
    if (r.status !== 429 && r.status < 500) return r
    const wait = Number(r.headers.get('retry-after')) * 1000 || 2000 * 2 ** i
    console.log(`  …Википедия просит подождать ${Math.round(wait / 1000)} с`)
    await sleep(wait)
  }
  return fetch(u, { headers: UA })
}
async function api(params) {
  const u = API + '?' + new URLSearchParams({ format: 'json', formatversion: '2', origin: '*', ...params })
  const r = await grab(u)
  if (!r.ok) throw new Error(`Википедия ответила ${r.status}`)
  return r.json()
}

async function urlsFor(title, name) {
  let j = await api({ action: 'query', titles: title.replace(/_/g, ' '), redirects: '1', prop: 'pageimages|images', piprop: 'thumbnail', pithumbsize: '1280', imlimit: '50' })
  let page = j.query?.pages?.[0]
  if (!page || page.missing) { // название статьи не совпало: ищем по имени места
    const s = await api({ action: 'query', list: 'search', srsearch: name + ' Москва', srlimit: '1' })
    const t = s.query?.search?.[0]?.title
    if (!t) return []
    j = await api({ action: 'query', titles: t, prop: 'pageimages|images', piprop: 'thumbnail', pithumbsize: '1280', imlimit: '50' })
    page = j.query?.pages?.[0]
  }
  const out = []
  if (page?.thumbnail?.source) out.push(page.thumbnail.source)
  const files = (page?.images ?? []).map((x) => x.title).filter((t) => /\.jpe?g$/i.test(t) && !SKIP.test(t)).slice(0, 12)
  if (files.length) {
    const info = await api({ action: 'query', titles: files.join('|'), prop: 'imageinfo', iiprop: 'url|size', iiurlwidth: '1280' })
    for (const p of info.query?.pages ?? []) {
      const ii = p.imageinfo?.[0]
      if (ii?.thumburl && ii.width >= 800 && ii.width >= ii.height * 0.9) out.push(ii.thumburl) // только горизонтальные и крупные
    }
  }
  return [...new Set(out)].slice(0, MAX)
}

let ok = 0, fail = []
for (const p of places) {
  const dir = join(process.cwd(), 'public', 'photos', p.slug)
  if (existsSync(dir) && readdirSync(dir).some((f) => /^\d{2}\.jpe?g$/i.test(f))) { console.log(`✓ ${p.name}: фото уже есть`); continue }
  try {
    const urls = await urlsFor(p.wiki, p.name)
    if (urls.length) mkdirSync(dir, { recursive: true })
    let n = 0
    for (const u of urls) {
      const r = await grab(u)
      if (!r.ok) continue
      writeFileSync(join(dir, String(++n).padStart(2, '0') + '.jpg'), Buffer.from(await r.arrayBuffer()))
      await sleep(900)
    }
    if (n) { ok++; console.log(`✓ ${p.name}: ${n} фото`) } else { fail.push(p.name); console.log(`✗ ${p.name}: фото не нашлось`) }
  } catch (e) { fail.push(p.name); console.log(`✗ ${p.name}: ${e.message}`) }
  await sleep(1000)
}
console.log(`\nГотово: скачано для ${ok} мест.${fail.length ? ` Без фото (в приложении их не будет): ${fail.join(', ')}` : ''}`)
