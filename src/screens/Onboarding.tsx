import { useState } from 'react'
import { useBackend } from '../lib/useBackend'

export function Onboarding() {
  const b = useBackend()
  const [name, setName] = useState('')
  const ok = name.trim().length > 0
  return (
    <div className="screen onboarding">
      <div className="alfa-logo big" aria-hidden="true">А</div>
      <h1>Альфа Мэтч</h1>
      <p className="muted">Свайпайте места рядом. Когда ваше «хочу» совпадёт с «хочу» друзей, соберём план.</p>
      <form onSubmit={(e) => { e.preventDefault(); if (ok) b.signIn(name) }}>
        <label htmlFor="name">Как вас зовут?</label>
        <input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Имя" autoComplete="given-name" autoFocus />
        <button className="btn primary" disabled={!ok}>Начать</button>
      </form>
    </div>
  )
}
