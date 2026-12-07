// Собирает список медиа мест: какие фото (NN.jpg) и видео (video.mp4) лежат в public/photos/<slug>/.
// Пишет public/photos/media.json. Приложение читает его при старте и не показывает места без фото.
// Запуск: npm run media (делается сам перед npm run deploy и npm run ios).
import { existsSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const dir = join(process.cwd(), 'public', 'photos')
if (!existsSync(dir)) { console.log('Папки public/photos нет: медиа не ищем, приложение покажет все места'); process.exit(0) }
const photos = {}
const videos = []
const people = existsSync(join(dir, 'people')) ? readdirSync(join(dir, 'people')).filter((f) => /\.jpe?g$/i.test(f)).map((f) => f.replace(/\.jpe?g$/i, '')) : []
for (const d of readdirSync(dir, { withFileTypes: true })) {
  if (!d.isDirectory() || d.name === 'people') continue
  const files = readdirSync(join(dir, d.name))
  const n = files.filter((f) => /^\d{2}\.jpe?g$/i.test(f)).length
  if (n) photos[d.name] = n
  if (files.includes('video.mp4')) videos.push(d.name)
}
writeFileSync(join(dir, 'media.json'), JSON.stringify({ photos, videos, people }, null, 1))
writeFileSync(join(dir, 'videos.json'), JSON.stringify(videos, null, 2))
console.log(`Фото друзей: ${people.length}. Фото есть у ${Object.keys(photos).length} мест, видео у ${videos.length}${videos.length ? ': ' + videos.join(', ') : ''}`)
