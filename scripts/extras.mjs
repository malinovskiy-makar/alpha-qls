// Докачивает для демо фото друзей и короткие видео к карточкам мест. Нужен интернет, запускается из npm run photos.
// Фото людей: Unsplash (Unsplash License), видео: Mixkit (Mixkit Stock Video Free License). В git не попадают.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const root = join(process.cwd(), 'public', 'photos')
const U = (id) => `https://images.unsplash.com/${id}?w=480&h=480&fit=crop&crop=faces&q=80&fm=jpg`
// Имена мужские — мужчины на фото, женские — женщины
const PEOPLE = {
  gosha: U('photo-1500648767791-00dcc994a43e'),
  sasha: U('photo-1624224416603-c908080780b1'),
  yan: U('photo-1667996113116-02fe641c5528'),
  anya: U('photo-1595380785068-8608441faa8e'),
  ksyusha: U('photo-1545263531-627adacb882b'),
  vera: U('photo-1565793244233-3d09028aad47'),
}
const M = (id) => `https://assets.mixkit.co/videos/${id}/${id}-720.mp4`
const VIDEOS = {
  surf_oasis: M(810), // латте-арт
  kochegar: M(51529), // компания друзей поднимает бокалы
  fillary: M(4743), // поют в микрофон
  katok_bauman: M(48673), // открытый каток
  gum_katok: M(27687), // каток вечером
  katok_v_parke_gorkogo: M(48674),
}

async function get(url, file) {
  if (existsSync(file)) return 'есть'
  const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh) AlfaMatchDemo' } })
  if (!r.ok) throw new Error(`ответ ${r.status}`)
  writeFileSync(file, Buffer.from(await r.arrayBuffer()))
  return 'скачано'
}

mkdirSync(join(root, 'people'), { recursive: true })
for (const [id, url] of Object.entries(PEOPLE)) {
  try { console.log(`✓ фото ${id}: ${await get(url, join(root, 'people', id + '.jpg'))}`) } catch (e) { console.log(`✗ фото ${id}: ${e.message}`) }
}
for (const [slug, url] of Object.entries(VIDEOS)) {
  const dir = join(root, slug)
  try { mkdirSync(dir, { recursive: true }); console.log(`✓ видео ${slug}: ${await get(url, join(dir, 'video.mp4'))}`) } catch (e) { console.log(`✗ видео ${slug}: ${e.message}`) }
}
