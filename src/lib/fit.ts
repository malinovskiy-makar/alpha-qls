// Размер интерфейса: 1rem = 16 px макета 834×1194. Считаем сами, а не через 100vw/100lvh:
// WebView на iPad после сворачивания или поворота иногда отдаёт устаревшие размеры,
// и всё приложение выглядит «отдалённым», пока не повернёшь планшет туда-обратно.
import { isNative } from './platform'

function size() {
  // В приложении экран всегда во весь рост и в портрете: берём размеры экрана, они не «плывут»
  const native = isNative()
  const sw = Math.min(screen.width, screen.height), sh = Math.max(screen.width, screen.height)
  const w = native ? sw : window.innerWidth
  const h = native ? sh : window.innerHeight
  const phone = Math.min(w, h) <= 600 && h > w
  const fs = phone ? Math.min(w / 27, h / 52) : Math.min(w / 52.125, h / 74.625)
  if (fs > 4) document.documentElement.style.fontSize = `${fs}px`
}

export function fitScreen() {
  size()
  const again = () => { size(); setTimeout(size, 120); setTimeout(size, 500) }
  window.addEventListener('resize', again)
  window.addEventListener('orientationchange', again)
  window.addEventListener('pageshow', again)
  document.addEventListener('visibilitychange', () => { if (!document.hidden) again() })
}
