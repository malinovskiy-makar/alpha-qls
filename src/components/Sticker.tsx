import type { ReactNode } from 'react'

// Пастельный стикер: подпись с наклоном и «тенью-подложкой», как наклейка.
export function Sticker({ children, bg = 'var(--lilac)', fg = '#121213', rot = -3, size = 'm', className = '' }:
  { children: ReactNode; bg?: string; fg?: string; rot?: number; size?: 's' | 'm' | 'l'; className?: string }) {
  return <span className={`sticker ${size} ${className}`} style={{ background: bg, color: fg, transform: `rotate(${rot}deg)` }}>{children}</span>
}
