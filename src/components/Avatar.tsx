// Кружок с первой буквой имени. size — в пикселях макета (834 px по ширине), переводится в rem.
export function Avatar({ u, size = 40, ring = 'var(--bg)' }: { u: { name: string; color: string }; size?: number; ring?: string }) {
  const r = size / 16
  return (
    <span className="avatar" title={u.name}
      style={{ width: `${r}rem`, height: `${r}rem`, background: u.color, fontSize: `${r * 0.4}rem`, boxShadow: `0 0 0 0.1875rem ${ring}` }}>
      {u.name === 'Вы' ? 'Я' : u.name.slice(0, 1).toUpperCase()}
    </span>
  )
}

export function AvatarStack({ users, size = 40, ring }: { users: { id?: string; name: string; color: string }[]; size?: number; ring?: string }) {
  return (
    <span className="avatar-stack" style={{ ['--ov' as string]: `${-size / 3 / 16}rem` }}>
      {users.map((u, i) => <Avatar key={u.id ?? i} u={u} size={size} ring={ring} />)}
    </span>
  )
}
