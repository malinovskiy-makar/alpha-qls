import { useCallback, useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { TabBar } from './components/TabBar'
import { useMatches } from './lib/useBackend'
import { NavContext, type LikesFilter, type Nav, type Route, type Tab } from './lib/nav'
import { clearConfetti } from './lib/feedback'
import { Feed } from './screens/Feed'
import { Likes } from './screens/Likes'
import { MapScreen } from './screens/MapScreen'
import { Friends } from './screens/Friends'
import { Profile } from './screens/Profile'
import { PlaceDetail } from './screens/PlaceDetail'
import { Plan } from './screens/Plan'
import { FriendProfile } from './screens/FriendProfile'
import { GroupStart, GroupResult } from './screens/Group'

export default function App() {
  const matches = useMatches()
  const [tab, setTabState] = useState<Tab>('feed')
  const [stack, setStack] = useState<Route[]>([])
  const [toastText, setToast] = useState<string | null>(null)

  const [likesFilter, setLikesFilter] = useState<LikesFilter>('all')
  const setTab = useCallback((t: Tab) => { clearConfetti(); setStack([]); setTabState(t); setLikesFilter('all') }, [])
  const push = useCallback((r: Route) => { if (r.kind !== 'plan') clearConfetti(); setStack((s) => [...s, r]) }, [])
  const back = useCallback(() => setStack((s) => s.slice(0, -1)), [])
  const toast = useCallback((t: string) => setToast(t), [])
  const [mapFocus, setMapFocus] = useState<Nav['mapFocus']>(null)
  const showOnMap = useCallback((id: string) => { setMapFocus((f) => ({ id, n: (f?.n ?? 0) + 1 })); setTab('map') }, [setTab])
  const openLikes = useCallback((f: LikesFilter) => { setTab('likes'); setLikesFilter(f) }, [setTab])
  const nav = useMemo<Nav>(() => ({ tab, setTab, push, back, toast, showOnMap, mapFocus, openLikes, likesFilter }),
    [tab, setTab, push, back, toast, showOnMap, mapFocus, openLikes, likesFilter])

  useEffect(() => {
    if (!toastText) return
    const t = setTimeout(() => setToast(null), 2600)
    return () => clearTimeout(t)
  }, [toastText])

  const top = stack[stack.length - 1]

  return (
    <NavContext.Provider value={nav}>
      <div className="app">
        <main className="content">
          {/* Карта держится смонтированной: WebGL-контекст дорогой, а перелёт камеры показываем один раз */}
          <div className="tabpane" hidden={tab !== 'map'}><MapScreen active={tab === 'map' && !top} /></div>
          {tab === 'feed' && <Feed />}
          {tab === 'likes' && <Likes />}
          {tab === 'friends' && <Friends />}
          {tab === 'profile' && <Profile />}
          <AnimatePresence>
            {top && (
              <motion.div key={stack.length + top.kind + ('id' in top ? top.id : '')} className="page"
                initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
                transition={{ type: 'spring', bounce: 0, visualDuration: 0.32 }}>
                {top.kind === 'place' && <PlaceDetail id={top.id} />}
                {top.kind === 'plan' && <Plan id={top.id} />}
                {top.kind === 'friend' && <FriendProfile id={top.id} />}
                {top.kind === 'group' && <GroupStart id={top.id} />}
                {top.kind === 'groupResult' && <GroupResult id={top.id} />}
              </motion.div>
            )}
          </AnimatePresence>
        </main>
        <TabBar tab={tab} onTab={setTab} badge={matches.length} />
        <AnimatePresence>
          {toastText && (
            <motion.div className="toast" role="status" initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }}>
              {toastText}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </NavContext.Provider>
  )
}
