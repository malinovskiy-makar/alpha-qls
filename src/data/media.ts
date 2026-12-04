// Видео мест: файл public/photos/<slug>/video.mp4 (в git не попадает, как и фото).
// Список мест с видео собирает `npm run media` в public/photos/videos.json, приложение читает его при старте.
import type { Place } from './places'

let VIDEO = new Set<string>()
export const hasVideo = (p: Place) => VIDEO.has(p.slug)
export const videoUrl = (p: Place) => `photos/${p.slug}/video.mp4`

export async function loadMedia(): Promise<boolean> {
  try {
    const r = await fetch('photos/videos.json', { cache: 'no-cache' })
    if (!r.ok) return false
    const list: unknown = await r.json()
    if (!Array.isArray(list)) return false
    VIDEO = new Set(list.filter((x): x is string => typeof x === 'string'))
    return VIDEO.size > 0
  } catch { return false }
}
