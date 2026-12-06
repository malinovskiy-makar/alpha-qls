// Где запущено приложение: внутри iOS-приложения (Capacitor) или в браузере
export const isNative = () => location.protocol === 'capacitor:' || !!(window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.()

/** Публичный адрес веб-версии: в QR и ссылках-приглашениях (внутри приложения свой адрес capacitor://, его камера не откроет) */
export const PUBLIC_URL = 'https://alfa-match-qls.netlify.app/'
