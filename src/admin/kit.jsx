import { createContext, useCallback, useContext, useRef, useState } from 'react'
import { ImagePlus, Loader2, X } from 'lucide-react'
import { uploadImage } from './api'
import { parsePhotoPos, photoStyle } from '../components/ui'

const ToastCtx = createContext(() => {})
export function ToastProvider({ children }) {
  const [msg, setMsg] = useState(null)
  const t = useRef()
  const show = useCallback((text, kind = 'ok') => {
    setMsg({ text, kind }); clearTimeout(t.current); t.current = setTimeout(() => setMsg(null), kind === 'erro' ? 4500 : 2600)
  }, [])
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {msg && <div key={msg.text + msg.kind} role="status" className={`anim-fade pointer-events-none fixed left-1/2 -translate-x-1/2 top-[calc(0.75rem+env(safe-area-inset-top))] z-[70] px-4 py-3 rounded-xl text-sm shadow-xl max-w-[90vw] ${msg.kind === 'erro' ? 'bg-red-600 text-white' : 'bg-white text-midnight font-semibold'}`}>{msg.text}</div>}
    </ToastCtx.Provider>
  )
}
export const useToast = () => useContext(ToastCtx)

export function Sheet({ open, onClose, title, children }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[60] bg-black/70 flex items-end sm:items-center justify-center" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} className="bg-ink border border-line w-full sm:max-w-lg max-h-[88vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4 sticky top-0 bg-ink -mt-1 pt-1 pb-2 z-10">
          <h3 className="font-display font-black italic uppercase text-white">{title}</h3>
          <button onClick={onClose} className="p-1 text-prata"><X /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Field({ label, children, className = '' }) {
  return <label className={`block ${className}`}><span>{label}</span>{children}</label>
}

export function ImageField({ label, value, onChange, folder, round, max }) {
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const ref = useRef()
  const pick = async (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    setBusy(true)
    const { url, error } = await uploadImage(f, folder, max)
    setBusy(false)
    e.target.value = ''
    if (error) return toast('Não consegui enviar a imagem: ' + error.message, 'erro')
    onChange(url)
  }
  return (
    <div>
      <span className="text-xs text-prata/70 block mb-1">{label}</span>
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => ref.current.click()} className={`relative w-20 h-20 ${round ? 'rounded-full' : 'rounded-xl'} bg-midnight border border-dashed border-line grid place-items-center overflow-hidden shrink-0`}>
          {busy ? <Loader2 className="animate-spin text-prata" /> : value ? <img src={value} alt="" className="w-full h-full object-cover" /> : <ImagePlus className="text-prata/60" />}
        </button>
        <div className="flex flex-col gap-1">
          <button type="button" className="btn-ghost py-1.5" onClick={() => ref.current.click()}>{value ? 'Trocar' : 'Enviar foto'}</button>
          {value && <button type="button" className="text-xs text-red-300 text-left" onClick={() => onChange(null)}>Remover</button>}
        </div>
        <input ref={ref} type="file" accept="image/*" className="hidden" onChange={pick} />
      </div>
    </div>
  )
}

// Ajuste do enquadramento da foto (arrastar ou usar os controles).
export function PhotoFramer({ src, value, onChange }) {
  const { x, y, z } = parsePhotoPos(value)
  const drag = useRef(null)
  const put = (nx, ny, nz) => onChange(`${Math.round(Math.min(100, Math.max(0, nx)))} ${Math.round(Math.min(100, Math.max(0, ny)))} ${Math.round(Math.min(2.5, Math.max(1, nz)) * 100) / 100}`)
  const down = (e) => { drag.current = { px: e.clientX, py: e.clientY, x, y }; e.currentTarget.setPointerCapture(e.pointerId) }
  const move = (e) => {
    const d = drag.current; if (!d) return
    const k = 100 / (112 * z)
    put(d.x - (e.clientX - d.px) * k, d.y - (e.clientY - d.py) * k, z)
  }
  const up = () => { drag.current = null }
  const range = (label, val, min, max, step, f) => (
    <label className="block">
      <span className="flex justify-between text-[11px] text-prata/60 mb-1"><span>{label}</span><span className="tabular-nums">{step < 1 ? `${val.toFixed(2).replace('.', ',')}×` : `${val}%`}</span></span>
      <input type="range" min={min} max={max} step={step} value={val} onChange={(e) => f(Number(e.target.value))} className="w-full accent-violeta" />
    </label>
  )
  return (
    <div className="rounded-2xl border border-line bg-midnight/60 p-3">
      <span className="text-xs text-prata/70 block mb-2">Enquadramento da foto · arraste para centralizar o rosto</span>
      <div className="flex items-center gap-4">
        <div onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
          className="w-28 h-28 rounded-full overflow-hidden bg-line shrink-0 touch-none cursor-grab active:cursor-grabbing ring-2 ring-violeta/60">
          <img src={src} alt="" draggable={false} className="w-full h-full object-cover select-none pointer-events-none" style={photoStyle(value)} />
        </div>
        <div className="flex flex-col items-center gap-1">
          <span className="w-10 h-10 rounded-full overflow-hidden bg-line"><img src={src} alt="" className="w-full h-full object-cover" style={photoStyle(value)} /></span>
          <span className="text-[10px] text-prata/50">nas listas</span>
        </div>
      </div>
      <div className="space-y-2 mt-3">
        {range('Horizontal', x, 0, 100, 1, (v) => put(v, y, z))}
        {range('Vertical', y, 0, 100, 1, (v) => put(x, v, z))}
        {range('Zoom', z, 1, 2.5, 0.05, (v) => put(x, y, v))}
        <button type="button" className="text-xs text-violeta" onClick={() => onChange('')}>Voltar ao padrão</button>
      </div>
    </div>
  )
}

export function Confirm({ open, text, onYes, onNo, yes = 'Confirmar', danger }) {
  return (
    <Sheet open={open} onClose={onNo} title="Confirmar">
      <p className="text-prata mb-5">{text}</p>
      <div className="grid grid-cols-2 gap-2"><button className="btn-ghost" onClick={onNo}>Cancelar</button><button className={danger ? 'btn-danger' : 'btn-primary'} onClick={onYes}>{yes}</button></div>
    </Sheet>
  )
}

// Guarda os campos de um formulário e só grava quando o admin toca em Salvar.
export function useForm(initial) {
  const [v, setV] = useState(initial)
  const set = (k) => (e) => setV((p) => ({ ...p, [k]: e?.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e }))
  return [v, set, setV]
}
