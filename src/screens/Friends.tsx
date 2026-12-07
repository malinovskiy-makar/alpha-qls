import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import qrcode from 'qrcode-generator'
import { Icon } from '../components/Icon'
import { Avatar, AvatarStack } from '../components/Avatar'
import { useBackend } from '../lib/useBackend'
import { useNav } from '../lib/nav'
import { sound } from '../lib/feedback'
import { plural } from './Feed'
import { ScreenHead } from '../components/Brand'
import { PUBLIC_URL } from '../lib/platform'


export function Friends() {
  const b = useBackend()
  const nav = useNav()
  const [invite, setInvite] = useState(false)
  const friends = b.friends()
  const rows = friends.map((f) => ({ f, c: b.common(f.id) })).sort((a, z) => z.c.pct - a.c.pct)
  const matches = b.matches().length
  const companies = b.companies()

  return (
    <div className="screen scroll pad">
      <ScreenHead title="Друзья" />
      <header className="page-head">
        <div className="head-stats">
          <span><b>{friends.length}</b> {plural(friends.length, 'друг', 'друга', 'друзей')}</span>
          <span><b>{companies.length}</b> {plural(companies.length, 'компания', 'компании', 'компаний')}</span>
          <span><b>{matches}</b> {plural(matches, 'мэтч', 'мэтча', 'мэтчей')}</span>
        </div>
      </header>

      <button className="add-friend" onClick={() => { sound.tap(); setInvite(true) }}>
        <span className="add-ic"><Icon n="plus" s={24} w={2.6} /></span>
        <span className="col grow left"><b className="t-20">Добавить друга</b><span>QR-код, ссылка или номер телефона</span></span>
        <Icon n="qr" s={24} />
      </button>

      <h2 className="h2">Мои компании</h2>
      <div className="col gap-12">
        {companies.map((c) => (
          <div key={c.id} className="company">
            <span className="company-ava" style={{ background: c.color }}>
              {c.members.slice(0, 4).map((id) => { const f = b.friend(id)!; return <i key={id} style={{ backgroundImage: f.photo ? `url(${f.photo})` : undefined, backgroundColor: f.color }} /> })}
              {c.members.length > 4 && <b>+{c.members.length - 3}</b>}
            </span>
            <div className="col gap-6 grow">
              <b className="t-21">{c.name}</b>
              <span className="row gap-10 muted">
                <AvatarStack users={c.members.map((id) => b.friend(id)!).slice(0, 4)} size={30} ring="var(--s1)" />
                {c.members.length + 1} {plural(c.members.length + 1, 'человек', 'человека', 'человек')}, {c.meta}
              </span>
            </div>
            <button className="btn light s" onClick={() => nav.push({ kind: 'group', id: c.id })}>Выбрать вместе</button>
          </div>
        ))}
      </div>

      <div className="row between baseline">
        <h2 className="h2">Близкие</h2>
        <span className="muted">Совпадение вкусов</span>
      </div>
      <div className="col">
        {rows.map(({ f, c }) => (
          <button key={f.id} className="friend-row" onClick={() => nav.push({ kind: 'friend', id: f.id })}>
            <Avatar u={f} size={52} />
            <span className="col grow left">
              <b className="t-18">{f.name}</b>
              <span className="muted">{c.places.length ? `${c.places.length} ${plural(c.places.length, 'общее «хочу»', 'общих «хочу»', 'общих «хочу»')}` : 'Общих «хочу» пока нет'}, {f.area}</span>
            </span>
            <b className="pct">{c.pct}%</b>
            <Icon n="chev" s={20} />
          </button>
        ))}
      </div>

      <AnimatePresence>{invite && <InviteSheet onClose={() => setInvite(false)} />}</AnimatePresence>
    </div>
  )
}

/** Приглашение: QR-код со ссылкой на этот же сайт, копирование, системное «Поделиться» и приглашение по номеру */
function InviteSheet({ onClose }: { onClose: () => void }) {
  const nav = useNav()
  const b = useBackend()
  const [phone, setPhone] = useState('')
  const [sent, setSent] = useState<string[]>([])
  const code = useMemo(() => Math.random().toString(36).slice(2, 8), [])
  const url = `${PUBLIC_URL}?invite=${code}`
  const svg = useMemo(() => {
    const q = qrcode(0, 'M')
    q.addData(url)
    q.make()
    return q.createSvgTag({ cellSize: 6, margin: 0, scalable: true })
  }, [url])
  const text = `${b.me().name === 'Вы' ? 'Друг' : b.me().name} зовёт в Альфа Мэтч: свайпаем места, и где совпадём, туда и пойдём`

  // Копирование: Clipboard API, а если WebView его не даёт — старый способ через скрытое поле
  const copy = async () => {
    let ok = false
    try { await navigator.clipboard.writeText(url); ok = true } catch {
      const t = document.createElement('textarea'); t.value = url; t.style.position = 'fixed'; t.style.opacity = '0'
      document.body.appendChild(t); t.select(); try { ok = document.execCommand('copy') } catch { ok = false } t.remove()
    }
    nav.toast(ok ? 'Ссылка скопирована' : url)
  }
  const share = async () => {
    if (!navigator.share) { await copy(); return }
    try { await navigator.share({ title: 'Альфа Мэтч', text, url }) } catch (e) {
      // закрыли окно — ничего не делаем; другая ошибка — хотя бы копируем ссылку
      if ((e as Error)?.name !== 'AbortError') await copy()
    }
  }
  const digits = phone.replace(/\D/g, '')
  const send = () => {
    if (digits.length < 10) return
    const pretty = '+7 ' + digits.slice(-10).replace(/(\d{3})(\d{3})(\d{2})(\d{2})/, '$1 $2-$3-$4')
    setSent((s) => [pretty, ...s])
    setPhone('')
    sound.want()
    nav.toast('Приглашение отправлено по СМС')
  }

  return (
    <motion.div className="sheet-backdrop" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.section className="sheet" role="dialog" aria-label="Добавить друга" onClick={(e) => e.stopPropagation()}
        initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', bounce: 0.1, visualDuration: 0.35 }}>
        <i className="sheet-handle" aria-hidden="true" />
        <h2 className="h2">Добавить друга</h2>
        <div className="invite">
          <div className="qr" dangerouslySetInnerHTML={{ __html: svg }} />
          <div className="col gap-12 grow">
            <b className="t-20">Пусть друг наведёт камеру</b>
            <span className="muted">Откроется Альфа Мэтч, и вы сразу окажетесь друзьями. Лайки друг друга увидите только при совпадении.</span>
            <div className="grid-2">
              <button className="btn light s" onClick={copy}><Icon n="link" s={18} /> Скопировать</button>
              <button className="btn ghost s" onClick={share}><Icon n="share" s={18} /> Поделиться</button>
            </div>
          </div>
        </div>
        <form className="row gap-10" onSubmit={(e) => { e.preventDefault(); send() }}>
          <input className="text-input grow" inputMode="tel" placeholder="+7 900 000-00-00" value={phone} onChange={(e) => setPhone(e.target.value)} aria-label="Номер телефона" />
          <button className="btn red s" disabled={digits.length < 10}>Пригласить</button>
        </form>
        {sent.length > 0 && (
          <div className="col gap-8">
            {sent.map((s) => (
              <div key={s} className="row gap-12 center-y sent-row">
                <Avatar u={{ name: '+', color: 'var(--s3)' }} size={36} ring="var(--s1)" />
                <span className="grow">{s}</span>
                <span className="muted">Ждём ответа</span>
              </div>
            ))}
          </div>
        )}
      </motion.section>
    </motion.div>
  )
}
