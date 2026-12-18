import { createContext, useCallback, useContext, useRef, useState } from 'react'
import { ImagePlus, Loader2, X } from 'lucide-react'
import { uploadImage } from './api'

const ToastCtx = createContext(() => {})
export function ToastProvider({ children }) {
  const [msg, setMsg] = useState(null)
  const t = useRef()
  const show = useCallback((text, kind = 'ok') => {
    setMsg({ text, kind }); clearTimeout(t.current); t.current = setTimeout(() => setMsg(null), 3200)
  }, [])
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {msg && <div className={`fixed left-1/2 -translate-x-1/2 bottom-24 z-[70] px-4 py-3 rounded-xl text-sm shadow-xl max-w-[90vw] ${msg.kind === 'erro' ? 'bg-red-600 text-white' : 'bg-white text-midnight font-semibold'}`}>{msg.text}</div>}
    </ToastCtx.Provider>
  )
}
export const useToast = () => useContext(ToastCtx)

export function Sheet({ open, onClose, title, children }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[60] bg-black/70 flex items-end sm:items-center justify-center" onClick={onClose}>
      <div className="bg-ink border border-line w-full sm:max-w-lg max-h-[88vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]" onClick={(e) => e.stopPropagation()}>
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
