import type { Frame } from '../data/pass'

type U = { name: string; color: string; photo?: string | null; frame?: Frame }

// Кружок с фото или первой буквой имени. size — в пикселях макета (834 px по ширине), переводится в rem.
// frame — рамка из наград Alfa Pass (только у «меня»).
export function Avatar({ u, size = 40, ring = 'var(--bg)' }: { u: U; size?: number; ring?: string }) {
  const r = size / 16
  const framed = u.frame && u.frame !== 'none'
  return (
    <span className={`avatar ${framed ? `framed f-${u.frame}` : ''}`} title={u.name}
      style={{ width: `${r}rem`, height: `${r}rem`, background: u.photo ? `center / cover url(${u.photo})` : u.color, fontSize: `${r * 0.4}rem`, boxShadow: framed ? undefined : `0 0 0 0.1875rem ${ring}` }}>
      {u.photo ? '' : u.name === 'Вы' ? 'Я' : u.name.slice(0, 1).toUpperCase()}
    </span>
  )
}

export function AvatarStack({ users, size = 40, ring }: { users: (U & { id?: string })[]; size?: number; ring?: string }) {
  return (
    <span className="avatar-stack" style={{ ['--ov' as string]: `${-size / 3 / 16}rem` }}>
      {users.map((u, i) => <Avatar key={u.id ?? i} u={u} size={size} ring={ring} />)}
    </span>
  )
}
