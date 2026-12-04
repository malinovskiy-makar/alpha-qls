// Собирает список мест с видео: ищет public/photos/<slug>/video.mp4 и пишет public/photos/videos.json.
// Запуск: npm run media (делается сам перед npm run deploy).
import { existsSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const dir = join(process.cwd(), 'public', 'photos')
if (!existsSync(dir)) { console.log('Папки public/photos нет: видео не ищем'); process.exit(0) }
const slugs = readdirSync(dir, { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(join(dir, d.name, 'video.mp4')))
  .map((d) => d.name)
writeFileSync(join(dir, 'videos.json'), JSON.stringify(slugs, null, 2))
console.log(`Видео найдено у ${slugs.length} мест${slugs.length ? ': ' + slugs.join(', ') : ''}`)
