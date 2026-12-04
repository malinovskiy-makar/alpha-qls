import { useState } from 'react'
import { photoUrl, type Place } from '../data/places'

// Фото места. Если файла нет (фото не скопированы локально) — тёмная заглушка с типом места.
export function Photo({ p, i, className, eager }: { p: Place; i?: number; className?: string; eager?: boolean }) {
  const src = photoUrl(p, i)
  const [broken, setBroken] = useState<string | null>(null)
  if (broken === src) return <div className={`photo-fallback ${className ?? ''}`}><span>{p.type}</span></div>
  return <img className={className} src={src} alt={p.name} draggable={false} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setBroken(src)} />
}
