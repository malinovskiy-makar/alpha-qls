import { useState } from 'react'
import { photoUrl, type Place } from '../data/places'

// Фото места. Если файла нет (фото не скопированы локально) — тёмная заглушка с названием.
export function Photo({ p, className }: { p: Place; className?: string }) {
  const [broken, setBroken] = useState(false)
  if (broken) return <div className={`photo-fallback ${className ?? ''}`}><span>{p.type}</span></div>
  return <img className={className} src={photoUrl(p)} alt={p.name} draggable={false} onError={() => setBroken(true)} />
}
