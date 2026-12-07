// Отклик на действия: салют. Звуков в приложении нет.
// Салют — только за событие: мэтч, договорились о вечере. За обычное «хочу» — маленькая вспышка у кнопки.
import confetti from 'canvas-confetti'
import { backend } from './backend'
import type { Fx } from '../data/pass'

export const PASTEL = ['#DFBFFF', '#9EDFFF', '#A0FAC6', '#D6F09A', '#FFCF99', '#FFCAC7']

const fx = (f: Fx) => backend.prefs().fx.includes(f)

const reduce = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Большой салют из точки (доли экрана 0…1) */
export function celebrate(x = 0.5, y = 0.42) {
  if (reduce()) return
  const tang = fx('tangerine')
  const base = { origin: { x, y }, colors: tang ? ['#FF9F1C', '#FFB347', '#F77F00', '#FFCF99', '#5BBF6A'] : PASTEL, ticks: 260, gravity: 0.9, scalar: tang ? 1.6 : 1.15, disableForReducedMotion: true, ...(tang ? { shapes: ['circle' as const] } : {}) }
  confetti({ ...base, particleCount: 90, spread: 75, startVelocity: 48 })
  if (fx('salute')) {
    // Салют: два залпа с краёв экрана навстречу друг другу
    setTimeout(() => { confetti({ ...base, origin: { x: 0, y: 0.7 }, angle: 60, particleCount: 80, spread: 55, startVelocity: 70 }); confetti({ ...base, origin: { x: 1, y: 0.7 }, angle: 120, particleCount: 80, spread: 55, startVelocity: 70 }) }, 250)
  }
  setTimeout(() => confetti({ ...base, particleCount: 60, spread: 120, startVelocity: 38, decay: 0.92 }), 160)
  setTimeout(() => confetti({ ...base, particleCount: 40, spread: 160, startVelocity: 28, shapes: ['circle'] }), 320)
}

let lastSpark = 0
/** Маленькая вспышка у кнопки «хочу»: не чаще раза в 2,5 секунды, чтобы не приедалась */
export function spark(el: Element | null) {
  if (!el || reduce()) return
  const now = Date.now()
  if (now - lastSpark < 2500) return
  lastSpark = now
  const r = el.getBoundingClientRect()
  confetti({
    origin: { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight },
    particleCount: 14, spread: 70, startVelocity: 22, ticks: 90, gravity: 1.1, scalar: 0.8,
    colors: ['#3CDC84', '#A0FAC6', '#D6F09A'], disableForReducedMotion: true,
  })
}

/** Убрать конфетти при переходе на другую вкладку, чтобы они не сыпались поверх чужого экрана */
export function clearConfetti() { confetti.reset() }
