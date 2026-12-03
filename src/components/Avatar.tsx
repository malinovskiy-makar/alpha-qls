import type { User } from '../lib/backend'

export function Avatar({ u, size = 32 }: { u: User; size?: number }) {
  return (
    <span className="avatar" style={{ width: size, height: size, background: u.color, fontSize: size * 0.42 }} title={u.name}>
      {u.name.slice(0, 1).toUpperCase()}
    </span>
  )
}
