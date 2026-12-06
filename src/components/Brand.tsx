import { metroLines } from '../data/metro'
import { priceInfo, type Place } from '../data/places'

/** Логотип «Альфа Мэтч» как на ролл-апе и NFC-табличке: Unbounded 800 в овальной плашке */
export function MatchLogo({ size = 'm', invert = false }: { size?: 's' | 'm' | 'l'; invert?: boolean }) {
  return <span className={`match-logo ${size} ${invert ? 'inv' : ''}`} role="img" aria-label="Альфа Мэтч">Альфа Мэтч</span>
}

/** Знак Альфа-Банка: «А» с подчёркиванием. Путь из официального логотипа (@alfalab/icons-logo) */
export function AlfaMark({ s = 24, color = 'currentColor' }: { s?: number; color?: string }) {
  return (
    <svg width={`${s / 16}rem`} height={`${s / 16}rem`} viewBox="0 0 17 24" aria-hidden="true">
      <path fill={color} d="M15.142 19.27H2V22h13.142v-2.73zM10.96 4c-.375-1.117-.807-2-2.287-2-1.479 0-1.94.878-2.333 2L2.273 15.559H4.97l.938-2.747h5.189l.87 2.747h2.868L10.96 4zm-4.266 6.49l1.843-5.478h.068l1.74 5.478H6.694h.001z" />
    </svg>
  )
}

/** Логотип «Альфа-Банк» целиком (знак и надпись) */
export function AlfaLogo({ h = 22, color = 'currentColor' }: { h?: number; color?: string }) {
  return (
    <svg height={`${h / 16}rem`} viewBox="0 0 104 24" aria-label="Альфа-Банк" role="img">
      <path fill={color} d="M98.122 5.95l-3.397 3.807V5.95h-2.457v9.608h2.457v-4.045l3.636 4.045h3.175l-4.472-5.034 4.148-4.574h-3.09zM87.934 9.534h-3.396V5.951H82.08v9.608h2.46V11.77h3.395v3.788h2.458V5.95h-2.458v3.583zm-71.341 1.622c-.059 1.792-.29 2.15-1.298 2.15v2.253h.376c2.512 0 3.116-1.298 3.209-4.182l.102-3.191h2.355v7.373h2.458V5.95h-7.031l-.171 5.205zm13.311-2.287H28.13V5.95h-2.458v9.608h4.267c2.68 0 3.635-1.74 3.635-3.38 0-2.116-1.332-3.312-3.67-3.312m-.187 4.574H28.13V11h1.587c.854 0 1.365.376 1.365 1.178 0 .87-.495 1.263-1.365 1.263zm11.861-7.712V2.161H39.12v3.567c-2.815.24-4.71 2.236-4.71 5.018 0 2.781 1.895 4.796 4.71 5.035v3.62h2.458v-3.62c2.815-.22 4.71-2.236 4.71-5.035 0-2.8-1.895-4.797-4.71-5.018zM39.12 13.46c-1.364-.188-2.218-1.211-2.218-2.713 0-1.501.853-2.526 2.218-2.713v5.428-.002zm2.458 0V8.033c1.365.187 2.218 1.212 2.218 2.713 0 1.501-.853 2.526-2.218 2.713m13.927-.852V9.38c0-2.355-1.5-3.84-4.027-3.84-2.526 0-3.993 1.571-4.113 3.209h2.492c.084-.358.46-.973 1.621-.973.956 0 1.57.444 1.57 1.604h-2.441c-2.185 0-3.483 1.144-3.483 3.055 0 1.911 1.42 3.362 3.465 3.362 1.5 0 2.333-.71 2.697-1.246.323.649 1.04 1.007 1.979 1.007h.854V13.34c-.444 0-.615-.205-.615-.733m-2.457-.632c0 1.11-.786 1.74-1.81 1.74-.887 0-1.587-.323-1.587-1.28 0-.956.768-1.09 1.433-1.09h1.964v.63zm12.99-4.659H63.29V4.602h6.366v-2.44h-8.943v13.397h5.325c2.952 0 4.642-1.467 4.642-4.164 0-2.543-1.69-4.08-4.642-4.08m-.119 5.82h-2.628V9.653h2.628c1.365 0 2.134.631 2.134 1.74 0 1.11-.767 1.74-2.134 1.74m14.164-.526V9.38c0-2.355-1.501-3.84-4.027-3.84-2.526 0-3.993 1.571-4.113 3.209h2.491c.085-.358.46-.973 1.622-.973.956 0 1.57.444 1.57 1.604h-2.442c-2.184 0-3.482 1.144-3.482 3.055 0 1.911 1.42 3.362 3.465 3.362 1.5 0 2.333-.71 2.696-1.246.324.649 1.041 1.007 1.98 1.007h.854V13.34c-.444 0-.615-.205-.615-.733m-2.458-.632c0 1.11-.785 1.74-1.808 1.74-.888 0-1.588-.323-1.588-1.28 0-.956.768-1.09 1.433-1.09h1.963v.63zM15.142 19.27H2V22h13.142v-2.73zM10.96 4c-.375-1.117-.807-2-2.287-2-1.479 0-1.94.878-2.333 2L2.273 15.559H4.97l.938-2.747h5.189l.87 2.747h2.868L10.96 4zm-4.266 6.49l1.843-5.478h.068l1.74 5.478H6.694h.001z" />
    </svg>
  )
}

/** Станция метро: значок «М» цвета линии (у пересадок — два) и название */
export function Metro({ name, dark = false }: { name: string; dark?: boolean }) {
  if (!name) return null
  const lines = metroLines(name)
  return (
    <span className={`metro ${dark ? 'dark' : ''}`}>
      <span className="metro-ms">
        {(lines.length ? lines : ['#EF161E']).slice(0, 2).map((c, i) => <i key={i} className="metro-m" style={{ background: c }}>М</i>)}
      </span>
      {name}
    </span>
  )
}

/** Уровень цен, как в Яндекс и Google Картах: ₽₽₽₽, закрашено столько, сколько стоит. У событий — «Билеты от …» */
export function Price({ p, dark = false }: { p: Place; dark?: boolean }) {
  const pi = priceInfo(p)
  if (pi.kind === 'none') return null
  if (pi.kind === 'free') return <span className={`price-chip ${dark ? 'dark' : ''}`}>Вход свободный</span>
  if (pi.kind === 'ticket') return <span className={`price-chip ${dark ? 'dark' : ''}`}>{pi.text}</span>
  return (
    <span className={`price-chip lvl ${dark ? 'dark' : ''}`} aria-label={`Уровень цен ${pi.level} из 4`}>
      {[1, 2, 3, 4].map((i) => <b key={i} className={i <= pi.level ? 'on' : ''}>₽</b>)}
    </span>
  )
}

/** Красная категория как в деке: «КАФЕ · ЗАВТРАКИ» */
export function CatTag({ children, small = false }: { children: React.ReactNode; small?: boolean }) {
  return <span className={`cat-tag ${small ? 's' : ''}`}>{children}</span>
}

/** Шапка экрана как в деке: красный знак Альфы, заголовок, круглые кнопки справа */
export function ScreenHead({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <header className="scr-head">
      <span className="alfa-badge" aria-hidden="true"><AlfaMark s={22} color="#fff" /></span>
      <h1 className="scr-title">{title}</h1>
      <div className="scr-actions">{children}</div>
    </header>
  )
}
