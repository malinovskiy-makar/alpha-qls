import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Шрифты лежат в приложении, чтобы всё работало без интернета на площадке
import App from './App'
import '@fontsource/onest/400.css'
import '@fontsource/onest/600.css'
import '@fontsource/unbounded/700.css'
import '@fontsource/unbounded/cyrillic-800.css'
import './styles.css'
import { loadMedia } from './data/media'
import { applyMedia } from './data/places'
import { fitScreen } from './lib/fit'
import { personPhoto } from './data/media'
import { DEMO_FRIENDS } from './data/people'

fitScreen()

// Без щипка-масштаба: приложение не должно «стягиваться»
for (const ev of ['gesturestart', 'gesturechange']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false })

// Сначала читаем список фото: места без фото не должны мелькнуть в ленте
const start = () => createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
void Promise.race([loadMedia(), new Promise((r) => setTimeout(r, 1500))]).then(() => {
  applyMedia()
  DEMO_FRIENDS.forEach((f) => { const u = personPhoto(f.id); if (u) f.photo = u }) // реальные фото друзей, если скачаны
  start()
})
