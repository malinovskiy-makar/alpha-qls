// Откуда «вырастает» полноэкранная карта районов: прямоугольник превью в профиле
let from: { x: number; y: number; w: number; h: number } | null = null
export const setZoomFrom = (r: DOMRect) => { from = { x: r.left, y: r.top, w: r.width, h: r.height } }
export const takeZoomFrom = () => { const f = from; from = null; return f }
