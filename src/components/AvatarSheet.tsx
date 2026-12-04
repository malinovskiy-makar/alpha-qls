import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { Icon } from './Icon'

// Смена аватара: снять камерой или выбрать из галереи, потом подвинуть и приблизить в круге.
// Итог — квадрат 480×480 в JPEG, хранится локально как data URL.
export function AvatarSheet({ photo, onSave, onClose }: { photo: string | null; onSave: (url: string | null) => void; onClose: () => void }) {
  const [src, setSrc] = useState<string | null>(null)
  const [view, setView] = useState(false)
  const cam = useRef<HTMLInputElement>(null)
  const gal = useRef<HTMLInputElement>(null)

  const pick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    const r = new FileReader()
    r.onload = () => setSrc(String(r.result))
    r.readAsDataURL(f)
  }

  return (
    <motion.div className="sheet-backdrop" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.section className="sheet" role="dialog" aria-label="Фото профиля" onClick={(e) => e.stopPropagation()}
        initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', bounce: 0.1, visualDuration: 0.35 }}>
        <i className="sheet-handle" aria-hidden="true" />
        <input ref={cam} type="file" accept="image/*" capture="user" hidden onChange={pick} />
        <input ref={gal} type="file" accept="image/*" hidden onChange={pick} />
        {src ? (
          <Cropper src={src} onCancel={() => setSrc(null)} onDone={(url) => { onSave(url); onClose() }} />
        ) : view && photo ? (
          <div className="col gap-20 center-x">
            <img className="ava-view" src={photo} alt="Ваше фото" />
            <div className="row gap-12 full">
              <button className="btn ghost grow" onClick={() => setView(false)}>Назад</button>
              <button className="btn light grow" onClick={() => gal.current?.click()}>Заменить</button>
            </div>
          </div>
        ) : (
          <div className="col gap-16">
            <h2 className="h2">Фото профиля</h2>
            <div className="ava-actions">
              <button className="ava-act" onClick={() => cam.current?.click()}><Icon n="camera" s={30} /><b>Сделать фото</b></button>
              <button className="ava-act" onClick={() => gal.current?.click()}><Icon n="image" s={30} /><b>Из галереи</b></button>
              {photo && <button className="ava-act" onClick={() => setView(true)}><Icon n="eye" s={30} /><b>Посмотреть</b></button>}
              {photo && <button className="ava-act danger" onClick={() => { onSave(null); onClose() }}><Icon n="trash" s={30} /><b>Удалить</b></button>}
            </div>
            <span className="muted">Фото видят только ваши друзья в Мэтче</span>
          </div>
        )}
      </motion.section>
    </motion.div>
  )
}

const BOX = 320 // сторона окна кадрирования в пикселях макета

function Cropper({ src, onCancel, onDone }: { src: string; onCancel: () => void; onDone: (url: string) => void }) {
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [z, setZ] = useState(1)
  const [pos, setPos] = useState({ x: 0, y: 0 })
  const box = useRef<HTMLDivElement>(null)
  const pts = useRef(new Map<number, { x: number; y: number }>())
  const pinch = useRef<{ d: number; z: number } | null>(null)

  useEffect(() => { const i = new Image(); i.onload = () => setImg(i); i.src = src }, [src])

  // Базовый масштаб: картинка покрывает круг целиком
  const px = () => (box.current?.getBoundingClientRect().width ?? BOX) // реальный размер окна на экране
  const cover = (w: number) => (img ? w / Math.min(img.width, img.height) : 1)
  const clamp = (p: { x: number; y: number }, zz = z) => {
    if (!img) return p
    const w = px(), s = cover(w) * zz
    const mx = Math.max(0, (img.width * s - w) / 2), my = Math.max(0, (img.height * s - w) / 2)
    return { x: Math.min(mx, Math.max(-mx, p.x)), y: Math.min(my, Math.max(-my, p.y)) }
  }

  const down = (e: React.PointerEvent) => { (e.target as Element).setPointerCapture(e.pointerId); pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY }) }
  const move = (e: React.PointerEvent) => {
    const prev = pts.current.get(e.pointerId)
    if (!prev) return
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pts.current.size === 2) {
      const [a, b] = [...pts.current.values()]
      const d = Math.hypot(a.x - b.x, a.y - b.y)
      if (!pinch.current) pinch.current = { d, z }
      const nz = Math.min(4, Math.max(1, pinch.current.z * d / pinch.current.d))
      setZ(nz); setPos((p) => clamp(p, nz))
    } else {
      setPos((p) => clamp({ x: p.x + e.clientX - prev.x, y: p.y + e.clientY - prev.y }))
    }
  }
  const up = (e: React.PointerEvent) => { pts.current.delete(e.pointerId); if (pts.current.size < 2) pinch.current = null }

  const save = () => {
    if (!img) return
    const out = 480, w = px(), s = cover(w) * z, k = out / w
    const c = document.createElement('canvas'); c.width = out; c.height = out
    const g = c.getContext('2d')!
    g.fillStyle = '#1C1C1E'; g.fillRect(0, 0, out, out)
    const dw = img.width * s * k, dh = img.height * s * k
    g.drawImage(img, out / 2 - dw / 2 + pos.x * k, out / 2 - dh / 2 + pos.y * k, dw, dh)
    onDone(c.toDataURL('image/jpeg', 0.86))
  }

  const w = BOX / 16
  return (
    <div className="col gap-20 center-x">
      <h2 className="h2">Подвиньте и приблизьте</h2>
      <div ref={box} className="crop-box" style={{ width: `${w}rem`, height: `${w}rem` }}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        {img && (() => {
          const s = cover(px()) * z
          return <img src={src} alt="" draggable={false} style={{ width: img.width * s, height: img.height * s, transform: `translate(-50%, -50%) translate(${pos.x}px, ${pos.y}px)` }} />
        })()}
        <i className="crop-mask" aria-hidden="true" />
      </div>
      <label className="zoom-row">
        <Icon n="minus" s={20} />
        <input type="range" min={1} max={4} step={0.01} value={z} aria-label="Масштаб"
          onChange={(e) => { const nz = Number(e.target.value); setZ(nz); setPos((p) => clamp(p, nz)) }} />
        <Icon n="plus" s={20} />
      </label>
      <div className="row gap-12 full">
        <button className="btn ghost grow" onClick={onCancel}>Другое фото</button>
        <button className="btn light grow" onClick={save} disabled={!img}>Сохранить</button>
      </div>
    </div>
  )
}
