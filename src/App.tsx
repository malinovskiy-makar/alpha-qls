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
import { AlfaPass } from './screens/AlfaPass'
import { Season } from './screens/Season'
import { StampScreen } from './screens/StampScreen'
import { backend } from './lib/backend'
import { setOrigin } from './data/places'
import { loadMedia } from './data/media'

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
  const [stamp, setStamp] = useState<{ id: string; how: 'nfc' | 'card'; n: number } | null>(null)
  const openStamp = useCallback((id: string, how: 'nfc' | 'card') => setStamp({ id, how, n: Date.now() }), [])
  const nav = useMemo<Nav>(() => ({ tab, setTab, push, back, toast, showOnMap, mapFocus, openLikes, likesFilter, openStamp }),
    [tab, setTab, push, back, toast, showOnMap, mapFocus, openLikes, likesFilter, openStamp])

  // Видео мест: если список есть, перерисовываем экраны
  const [, setMediaReady] = useState(false)
  useEffect(() => { void loadMedia().then((ok) => ok && setMediaReady(true)) }, [])

  // Ссылки снаружи: NFC-метка ведёт на ?stamp=<место>, приглашение друга — на ?invite=<код>
  useEffect(() => {
    const q = new URLSearchParams(location.search)
    const st = q.get('stamp'), inv = q.get('invite')
    if (st) setStamp({ id: st, how: q.get('how') === 'card' ? 'card' : 'nfc', n: Date.now() })
    if (inv) setToast('Приглашение принято. Свайпайте, и общие «хочу» станут мэтчами')
    if (st || inv) {
      q.delete('stamp'); q.delete('how'); q.delete('invite')
      history.replaceState(null, '', location.pathname + (q.toString() ? `?${q}` : '') + location.hash)
    }
    if (backend.prefs().origin === 'me' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((p) => setOrigin([p.coords.longitude, p.coords.latitude]), () => backend.setPrefs({ origin: 'hilton' }), { timeout: 8000, maximumAge: 300000 })
    }
  }, [])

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
                {top.kind === 'pass' && <AlfaPass />}
                {top.kind === 'season' && <Season />}
              </motion.div>
            )}
          </AnimatePresence>
        </main>
        <TabBar tab={tab} onTab={setTab} badge={matches.length} />
        <AnimatePresence>
          {stamp && <StampScreen key={stamp.n} id={stamp.id} how={stamp.how} onClose={() => { clearConfetti(); setStamp(null) }} onPassport={() => { setStamp(null); setTab('profile') }} />}
        </AnimatePresence>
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
