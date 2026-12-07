import { useId } from 'react'
import { FINAL_STAMP, type Place } from '../data/places'
import { districtOf } from '../data/districts'

// Круглый штамп паспорта: кольцо с текстом по кругу, название места в центре и дата.
// Рисуется SVG, поэтому одинаково чёткий и в ячейке паспорта, и на большой 3D-медали.
export function StampMark({ name, ring, date, color, ink, size = '6rem', rot = 0, rough = true }: {
  name: string; ring: string; date: string; color: string; ink: string; size?: string; rot?: number; rough?: boolean
}) {
  const id = useId().replace(/:/g, '')
  const lines = splitName(name)
  const longest = Math.max(...lines.map((l) => l.length))
  const fs = Math.min(19, 104 / (longest * 0.74))
  const ringText = `${ring} • ПАСПОРТ РАЙОНА • ЗИМА • `.toUpperCase()
  return (
    <svg className="stamp-mark" viewBox="0 0 200 200" width={size} height={size} style={{ transform: `rotate(${rot}deg)` }} aria-label={`Штамп: ${name}`}>
      <defs>
        <path id={`c${id}`} d="M100,100 m-74,0 a74,74 0 1,1 148,0 a74,74 0 1,1 -148,0" />
        {rough && (
          <filter id={`r${id}`}>
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" />
            <feDisplacementMap in="SourceGraphic" scale="2.2" />
          </filter>
        )}
      </defs>
      <circle cx="100" cy="100" r="97" fill={color} />
      <g fill="none" stroke={ink} filter={rough ? `url(#r${id})` : undefined}>
        <circle cx="100" cy="100" r="90" strokeWidth="3.5" />
        <circle cx="100" cy="100" r="60" strokeWidth="2" />
        <text fill={ink} stroke="none" fontFamily="Onest, sans-serif" fontWeight="600" fontSize="12.5" letterSpacing="2.2">
          <textPath href={`#c${id}`} startOffset="0" textLength={2 * Math.PI * 74 - 8} lengthAdjust="spacing">{ringText}</textPath>
        </text>
        <g fill={ink} stroke="none" textAnchor="middle" fontFamily="Unbounded, sans-serif" fontWeight="700">
          {lines.map((l, i) => <text key={i} x="100" y={100 + (i - (lines.length - 1) / 2) * (fs + 3) + fs * 0.12} fontSize={fs}>{l}</text>)}
          <text x="100" y={100 + (lines.length / 2) * (fs + 3) + 12} fontSize="10.5" fontFamily="Onest, sans-serif" fontWeight="600" letterSpacing="1">{date.toUpperCase()}</text>
        </g>
      </g>
    </svg>
  )
}

/** Название в одну-две строки, без обрыва посреди слова; очень длинное — с многоточием */
function splitName(name: string): string[] {
  const n = name.replace(/[«»"]/g, '').trim()
  if (n.length <= 11) return [n]
  const words = n.split(/\s+/)
  let best: string[] = [n], score = Infinity
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ')
    const s = Math.max(a.length, b.length)
    if (s < score) { score = s; best = [a, b] }
  }
  return best.map((l) => (l.length > 14 ? l.slice(0, 13) + '…' : l))
}

export function stampDate(at: number) {
  return new Date(at).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }).replace('.', '')
}

/** Как выглядит штамп места: цвет района, у штампа финала — красный Альфы */
export function stampLook(p: Place) {
  if (p.id === FINAL_STAMP.id) return { name: 'Финал Cup Moscow', ring: 'Changellenge Cup Moscow 2026', color: 'var(--red)', ink: '#FFFFFF' }
  const d = districtOf(p)
  return { name: p.name, ring: d.name, color: d.color, ink: d.ink }
}
