import { useState } from 'react'
import { TabBar, type Tab } from './components/TabBar'
import { useBackend, useMatches } from './lib/useBackend'
import { Onboarding } from './screens/Onboarding'
import { Feed } from './screens/Feed'
import { Likes } from './screens/Likes'
import { MapScreen } from './screens/MapScreen'
import { Friends } from './screens/Friends'
import { Profile } from './screens/Profile'

export default function App() {
  const b = useBackend()
  const matches = useMatches()
  const [tab, setTab] = useState<Tab>('feed')

  if (!b.me()) return <div className="app"><Onboarding /></div>

  return (
    <div className="app">
      <main className="content">
        {tab === 'feed' && <Feed />}
        {tab === 'likes' && <Likes />}
        {tab === 'map' && <MapScreen />}
        {tab === 'friends' && <Friends />}
        {tab === 'profile' && <Profile />}
      </main>
      <TabBar tab={tab} onTab={setTab} badge={matches.length} />
    </div>
  )
}
