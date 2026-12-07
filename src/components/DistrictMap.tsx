import { useMemo } from 'react'
import { activeDistricts, ALL_DISTRICTS, type District } from '../data/districts'

/** Карта районов Москвы для паспорта: собраны все штампы — красный Альфы, часть — жёлтый, ничего — серый.
 *  Районы без мест приложения — тёмные, только контур. Рисуется SVG, без интернета и без WebGL. */
export function DistrictMap({ counts, onPick, labels = true, focus = 'active', sel }: {
  counts: Map<string, number>; onPick?: (d: District) => void; labels?: boolean; focus?: 'active' | 'all'; sel?: string | null
}) {
  const active = useMemo(() => activeDistricts(), [])
  const act = new Set(active.map((d) => d.id))
  const shown = focus === 'all' ? ALL_DISTRICTS : ALL_DISTRICTS.filter((d) => act.has(d.id) || near(d, active))
  // Проекция: долгота сжата на cos(55.75°), чтобы Москва не была приплюснутой
  const K = Math.cos((55.75 * Math.PI) / 180)
  const xs = shown.flatMap((d) => d.ring.map((p) => p[0] * K)), ys = shown.flatMap((d) => d.ring.map((p) => p[1]))
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys)
  const W = 1000, H = Math.round((W * (y1 - y0)) / (x1 - x0))
  const rank = (d: District) => (d.id === sel ? 2 : act.has(d.id) ? 1 : 0)
  const P = (p: [number, number]) => `${(((p[0] * K - x0) / (x1 - x0)) * W).toFixed(1)},${(((y1 - p[1]) / (y1 - y0)) * H).toFixed(1)}`
  return (
    <svg className="dmap" viewBox={`-10 -10 ${W + 20} ${H + 20}`} role="img" aria-label="Карта районов Москвы">
      {/* Сначала районы без мест, поверх — районы с местами, выбранный — самым верхним: так тап всегда попадает в нужный район */}
      {[...shown].sort((a, z) => rank(a) - rank(z)).map((d) => {
        const n = counts.get(d.id) ?? 0, on = act.has(d.id)
        const cls = !on ? 'off' : n >= d.goal ? 'done' : n > 0 ? 'part' : 'none'
        return (
          <g key={d.id} className={`dm ${cls}${sel === d.id ? ' sel' : ''}`} onClick={on && onPick ? () => onPick(d) : undefined}>
            <polygon points={d.ring.map(P).join(' ')} />
          </g>
        )
      })}
      {labels && shown.filter((d) => act.has(d.id)).map((d) => {
        const n = counts.get(d.id) ?? 0
        const [x, y] = P(d.c).split(',').map(Number)
        const cls = n >= d.goal ? 'done' : n > 0 ? 'part' : 'none'
        return (
          <g key={'l' + d.id} className={`dm-l ${cls}`} transform={`translate(${x},${y})`} onClick={onPick ? () => onPick(d) : undefined}>
            <text y={6}>{d.name.length > 14 ? d.name.slice(0, 13) + '.' : d.name}</text>
          </g>
        )
      })}
    </svg>
  )
}

function near(d: District, act: District[]) {
  return act.some((a) => Math.abs(a.c[0] - d.c[0]) < 0.06 && Math.abs(a.c[1] - d.c[1]) < 0.035)
}
