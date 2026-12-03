// Иконки — из набора screens_10_12/kit/kit.js, обводка 2px.
import type { ReactElement } from 'react'
type Name = 'feed' | 'likes' | 'map' | 'friends' | 'profile' | 'x' | 'heart' | 'pin' | 'spark' | 'reset'

const paths: Record<Name, ReactElement> = {
  feed: (<><rect x="6" y="3" width="12" height="16" rx="3" fill="currentColor" fillOpacity=".18" /><path d="M3.5 6.5v11M20.5 6.5v11" strokeLinecap="round" /></>),
  likes: <path d="M12 20s-7-4.3-8.9-8.6C1.7 8.2 3.6 4.6 7.1 4.6c2 0 3.4 1 4.9 2.8 1.5-1.8 2.9-2.8 4.9-2.8 3.5 0 5.4 3.6 4 6.8C19 15.7 12 20 12 20Z" strokeLinejoin="round" />,
  heart: <path d="M12 20s-7-4.3-8.9-8.6C1.7 8.2 3.6 4.6 7.1 4.6c2 0 3.4 1 4.9 2.8 1.5-1.8 2.9-2.8 4.9-2.8 3.5 0 5.4 3.6 4 6.8C19 15.7 12 20 12 20Z" fill="currentColor" stroke="none" />,
  map: (<><path d="M9 4 3 6.5v13L9 17l6 2.5 6-2.5V4l-6 2.5Z" strokeLinejoin="round" /><path d="M9 4v13M15 6.5v13" /></>),
  friends: (<><circle cx="9" cy="8.5" r="3.5" /><path d="M2.5 19.5c.8-3.3 3.3-5 6.5-5s5.7 1.7 6.5 5" strokeLinecap="round" /><circle cx="17" cy="9.5" r="2.7" /><path d="M17.5 14.6c2.2.3 3.6 1.9 4.1 4.4" strokeLinecap="round" /></>),
  profile: (<><circle cx="12" cy="12" r="9.5" /><circle cx="12" cy="10" r="3.3" /><path d="M5.8 18.6c1.3-2.3 3.4-3.5 6.2-3.5s4.9 1.2 6.2 3.5" strokeLinecap="round" /></>),
  x: <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />,
  pin: (<><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.3" /></>),
  spark: <path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2Z" strokeLinejoin="round" />,
  reset: (<><path d="M4 12a8 8 0 1 0 2.4-5.7" strokeLinecap="round" /><path d="M4 4v4h4" strokeLinecap="round" strokeLinejoin="round" /></>),
}

export function Icon({ n, s = 24, w = 2 }: { n: Name; s?: number; w?: number }) {
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} aria-hidden="true">
      {paths[n]}
    </svg>
  )
}
