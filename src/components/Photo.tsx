import { useState } from 'react'
import { photoUrl, type Place } from '../data/places'
import { hasVideo, videoUrl } from '../data/media'

// Фото места. Если файла нет (фото не скопированы локально) — тёмная заглушка с типом места.
// Если у места есть видео, на главном кадре карусели (i = hero) играет оно, а главное фото служит обложкой.
export function Photo({ p, i, className, eager }: { p: Place; i?: number; className?: string; eager?: boolean }) {
  const src = photoUrl(p, i)
  const [broken, setBroken] = useState<string | null>(null)
  const [noVideo, setNoVideo] = useState(false)
  if (i !== undefined && i === p.hero && hasVideo(p) && !noVideo) {
    return <video className={className} src={videoUrl(p)} poster={broken === src ? undefined : src} autoPlay muted loop playsInline preload="auto" onError={() => setNoVideo(true)} />
  }
  if (broken === src) return <div className={`photo-fallback ${className ?? ''}`}><span>{p.type}</span></div>
  return <img className={className} src={src} alt={p.name} draggable={false} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setBroken(src)} />
}
