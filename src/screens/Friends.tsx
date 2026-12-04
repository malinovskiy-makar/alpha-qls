import { Icon } from '../components/Icon'
import { Avatar, AvatarStack } from '../components/Avatar'
import { useBackend } from '../lib/useBackend'
import { useNav } from '../lib/nav'
import { plural } from './Feed'

const ROT = [-4, 3, -2]

export function Friends() {
  const b = useBackend()
  const nav = useNav()
  const friends = b.friends()
  const rows = friends.map((f) => ({ f, c: b.common(f.id) })).sort((a, z) => z.c.pct - a.c.pct)

  const share = async () => {
    const data = { title: 'Alfa Match', text: 'Свайпай места со мной в Alfa Match — увидим, куда хотим вместе' }
    try {
      if (navigator.share) await navigator.share(data)
      else nav.toast('Ссылка-приглашение появится, когда подключим общий сервер')
    } catch { /* закрыли окно «Поделиться» */ }
  }

  return (
    <div className="screen scroll pad">
      <header className="col gap-6">
        <h1 className="h1">Друзья</h1>
        <p className="muted l">Компании, с которыми вы выбираете, куда пойти</p>
      </header>

      <button className="add-friend" onClick={share}>
        <span className="add-ic"><Icon n="plus" s={24} w={2.6} /></span>
        <span className="col grow left"><b className="t-20">Добавить друга</b><span>По ссылке, QR-коду или номеру телефона</span></span>
        <Icon n="link" s={22} />
      </button>

      <div className="row between baseline">
        <h2 className="h2">Мои компании</h2>
      </div>
      <div className="col gap-12">
        {b.companies().map((c, i) => (
          <div key={c.id} className="company">
            <span className="company-ic" style={{ background: c.color, transform: `rotate(${ROT[i % 3]}deg)` }}>{c.name[0]}</span>
            <div className="col gap-6 grow">
              <b className="t-21">{c.name}</b>
              <span className="row gap-10 muted">
                <AvatarStack users={c.members.map((id) => b.friend(id)!).slice(0, 4)} size={30} ring="var(--s1)" />
                {c.members.length + 1} {plural(c.members.length + 1, 'человек', 'человека', 'человек')} · {c.meta}
              </span>
            </div>
            <button className="btn light s" onClick={() => nav.push({ kind: 'group', id: c.id })}>Выбрать вместе</button>
          </div>
        ))}
      </div>

      <div className="row between baseline">
        <h2 className="h2">Близкие · {friends.length}</h2>
        <span className="muted">совпадение вкусов</span>
      </div>
      <div className="col">
        {rows.map(({ f, c }) => (
          <button key={f.id} className="friend-row" onClick={() => nav.push({ kind: 'friend', id: f.id })}>
            <Avatar u={f} size={52} />
            <span className="col grow left">
              <b className="t-18">{f.name}</b>
              <span className="muted">{c.places.length ? `${c.places.length} ${plural(c.places.length, 'общее «хочу»', 'общих «хочу»', 'общих «хочу»')}` : 'Общих «хочу» пока нет'} · {f.area}</span>
            </span>
            <b className="pct">{c.pct}%</b>
            <Icon n="chev" s={20} />
          </button>
        ))}
      </div>
    </div>
  )
}
