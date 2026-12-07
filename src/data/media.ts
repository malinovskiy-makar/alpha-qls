// Медиа мест: фото public/photos/<slug>/NN.jpg и видео public/photos/<slug>/video.mp4 (в git не попадают).
// Список собирает `npm run media` в public/photos/media.json, приложение читает его при старте.
// Если списка нет (например, свежая копия без фото), показываем все места с заглушками.
import type { Place } from './places'

let VIDEO = new Set<string>()
let PHOTOS: Record<string, number> | null = null
let PEOPLE = new Set<string>()
/** Реальное фото друга (public/photos/people/<id>.jpg), если скачано */
export const personPhoto = (id: string) => (PEOPLE.has(id) ? `photos/people/${id}.jpg` : null)
export const hasVideo = (p: Place) => VIDEO.has(p.slug)
export const videoUrl = (p: Place) => `photos/${p.slug}/video.mp4`
/** Есть ли у места хотя бы одно фото. Пока список не загружен, считаем, что есть */
export const hasPhoto = (p: Place) => !PHOTOS || (PHOTOS[p.slug] ?? 0) > 0
/** Сколько фото реально лежит в папке места (или null, если список не загружен) */
export const photosIn = (p: Place) => (PHOTOS ? PHOTOS[p.slug] ?? 0 : null)

export async function loadMedia(): Promise<boolean> {
  try {
    const r = await fetch('photos/media.json', { cache: 'no-cache' })
    if (r.ok) {
      const m = await r.json() as { photos?: Record<string, number>; videos?: string[]; people?: string[] }
      PEOPLE = new Set((m.people ?? []).filter((x): x is string => typeof x === 'string'))
      if (m && typeof m === 'object' && m.photos && Object.keys(m.photos).length) PHOTOS = m.photos
      VIDEO = new Set((m.videos ?? []).filter((x): x is string => typeof x === 'string'))
      return true
    }
    const v = await fetch('photos/videos.json', { cache: 'no-cache' })
    if (!v.ok) return false
    const list: unknown = await v.json()
    if (Array.isArray(list)) VIDEO = new Set(list.filter((x): x is string => typeof x === 'string'))
    return true
  } catch { return false }
}
