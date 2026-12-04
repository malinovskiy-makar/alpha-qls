// Отклик на действия: короткие синтезированные звуки (у iPad нет виброотклика) и салют.
// Салют — только за событие: мэтч, договорились о вечере. За обычное «хочу» — маленькая вспышка у кнопки.
import confetti from 'canvas-confetti'
import { backend } from './backend'

export const PASTEL = ['#DFBFFF', '#9EDFFF', '#A0FAC6', '#D6F09A', '#FFCF99', '#FFCAC7']

let ctx: AudioContext | null = null
function ac() {
  if (!ctx) {
    const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!C) return null
    ctx = new C()
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function tone(freq: number, at: number, dur: number, type: OscillatorType = 'sine', gain = 0.12, slideTo?: number) {
  const a = ac()
  if (!a) return
  const t = a.currentTime + at
  const o = a.createOscillator()
  const g = a.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(gain, t + 0.012)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(a.destination)
  o.start(t)
  o.stop(t + dur + 0.02)
}

export const sound = {
  want() { if (!backend.sound()) return; tone(520, 0, 0.12, 'triangle', 0.1, 880); tone(1040, 0.06, 0.1, 'sine', 0.05) },
  nope() { if (!backend.sound()) return; tone(300, 0, 0.14, 'triangle', 0.1, 170) },
  tap() { if (!backend.sound()) return; tone(1400, 0, 0.04, 'sine', 0.04) },
  match() {
    if (!backend.sound()) return
    ;[523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.07, 0.5, 'triangle', 0.09))
    tone(1568, 0.34, 0.6, 'sine', 0.04)
  },
  /** Штамп: глухой удар печати и короткий звон */
  stamp() {
    if (!backend.sound()) return
    tone(150, 0, 0.22, 'sine', 0.28, 55)
    ;[783.99, 1174.66, 1567.98].forEach((f, i) => tone(f, 0.12 + i * 0.08, 0.7, 'sine', 0.06))
  },
}

const reduce = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Большой салют из точки (доли экрана 0…1) */
export function celebrate(x = 0.5, y = 0.42) {
  if (reduce()) return
  const base = { origin: { x, y }, colors: PASTEL, ticks: 260, gravity: 0.9, scalar: 1.15, disableForReducedMotion: true }
  confetti({ ...base, particleCount: 90, spread: 75, startVelocity: 48 })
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
