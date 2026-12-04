// Отклик на действия: короткие синтезированные звуки (у iPad нет виброотклика) и салют.
// Салют — только за событие: мэтч, договорились о вечере. За обычное «хочу» — маленькая вспышка у кнопки.
import confetti from 'canvas-confetti'
import { backend } from './backend'
import type { Fx } from '../data/pass'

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

const fx = (f: Fx) => backend.prefs().fx.includes(f)

/** Короткий шум: хруст снега под ногой */
function crunch() {
  const a = ac()
  if (!a) return
  const len = Math.floor(a.sampleRate * 0.16)
  const buf = a.createBuffer(1, len, a.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < 0.35 ? 1 : 0.15) * (1 - i / len)
  const src = a.createBufferSource(); src.buffer = buf
  const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = 0.8
  const g = a.createGain(); g.gain.value = 0.35
  src.connect(f).connect(g).connect(a.destination)
  src.start()
}

export const sound = {
  want() {
    if (!backend.sound()) return
    if (fx('snow')) { crunch(); return }
    tone(520, 0, 0.12, 'triangle', 0.1, 880); tone(1040, 0.06, 0.1, 'sine', 0.05)
  },
  nope() { if (!backend.sound()) return; tone(300, 0, 0.14, 'triangle', 0.1, 170) },
  tap() { if (!backend.sound()) return; tone(1400, 0, 0.04, 'sine', 0.04) },
  match() {
    if (!backend.sound()) return
    if (fx('bells')) {
      // Бубенцы: быстрые высокие звоночки с лёгким разбросом
      for (let i = 0; i < 9; i++) { const f = [2093, 2349, 2637, 3136][i % 4] * (1 + (Math.random() - 0.5) * 0.02); tone(f, i * 0.055, 0.35, 'sine', 0.05); tone(f * 2.76, i * 0.055, 0.12, 'sine', 0.015) }
      tone(1046.5, 0.5, 0.8, 'triangle', 0.06)
      return
    }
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
