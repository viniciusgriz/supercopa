import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown } from 'lucide-react'

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// Número que pula quando muda (gol, ponto novo). Não anima na primeira exibição.
export function Bump({ value, className = '' }) {
  const prev = useRef(value)
  const [n, setN] = useState(0)
  useEffect(() => {
    if (prev.current !== value) { prev.current = value; setN((x) => x + 1) }
  }, [value])
  return <span key={n} className={`inline-block ${n ? 'anim-bump' : ''} ${className}`}>{value}</span>
}

// Conta de 0 até o valor quando aparece na tela.
export function CountUp({ value, duration = 700, decimals = 0 }) {
  const num = Number(value)
  const [v, setV] = useState(Number.isFinite(num) && !reduced() ? 0 : num)
  const ref = useRef(null)
  useEffect(() => {
    if (!Number.isFinite(num) || reduced()) { setV(num); return }
    let raf, start
    const run = () => {
      const step = (t) => {
        start ??= t
        const p = Math.min(1, (t - start) / duration)
        setV(num * (1 - Math.pow(1 - p, 3)))
        if (p < 1) raf = requestAnimationFrame(step)
      }
      raf = requestAnimationFrame(step)
    }
    const el = ref.current
    if (!el || !('IntersectionObserver' in window)) { run(); return () => cancelAnimationFrame(raf) }
    const io = new IntersectionObserver(([en]) => { if (en.isIntersecting) { io.disconnect(); run() } }, { threshold: 0.3 })
    io.observe(el)
    return () => { io.disconnect(); cancelAnimationFrame(raf) }
  }, [num, duration])
  if (!Number.isFinite(num)) return <span ref={ref}>{value}</span>
  return <span ref={ref} className="tabular-nums">{v.toFixed(decimals).replace('.', ',')}</span>
}

// Barra que cresce até a largura certa ao aparecer.
export function Grow({ pct, className = '', style }) {
  const [w, setW] = useState(reduced() ? pct : 0)
  useEffect(() => { const t = requestAnimationFrame(() => setW(pct)); return () => cancelAnimationFrame(t) }, [pct])
  return <div className={`h-full transition-[width] duration-700 ease-[cubic-bezier(.2,.7,.2,1)] ${className}`} style={{ ...style, width: `${w}%` }} />
}

// Painel que sobe de baixo, com fundo escurecido; anima também ao fechar.
export function Sheet({ open, onClose, title, children }) {
  const [mounted, setMounted] = useState(open)
  const [leaving, setLeaving] = useState(false)
  useEffect(() => {
    if (open) { setMounted(true); setLeaving(false) }
    else if (mounted) { setLeaving(true); const t = setTimeout(() => { setMounted(false); setLeaving(false) }, reduced() ? 0 : 220); return () => clearTimeout(t) }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!mounted) return
    const k = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', k)
    const o = document.body.style.overflow; document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', k); document.body.style.overflow = o }
  }, [mounted, onClose])
  if (!mounted) return null
  return createPortal(
    <div className={`fixed inset-0 z-[60] ${leaving ? 'anim-fade-out' : 'anim-fade'} bg-black/60 backdrop-blur-[2px]`} onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title}
        className={`absolute bottom-0 inset-x-0 mx-auto max-w-lg bg-ink/95 backdrop-blur-xl border-t border-x border-white/10 rounded-t-[28px] shadow-[0_-20px_60px_-10px_rgba(66,56,209,0.35)] ${leaving ? 'anim-sheet-down' : 'anim-sheet-up'}`}
        onClick={(e) => e.stopPropagation()}>
        <div className="pt-2.5 pb-1 grid place-items-center"><span className="w-10 h-1 rounded-full bg-white/20" /></div>
        {title && <p className="px-5 pt-1 pb-2 text-white font-semibold text-[17px]">{title}</p>}
        <div className="max-h-[70vh] overflow-y-auto overscroll-contain px-2 pb-[calc(1rem+env(safe-area-inset-bottom))]">{children}</div>
      </div>
    </div>,
    document.body
  )
}

// Seletor próprio (no lugar do select nativo): botão + lista que sobe de baixo.
export function Select({ value, onChange, options, label, className = '' }) {
  const [open, setOpen] = useState(false)
  const cur = options.find((o) => String(o.value) === String(value)) || options[0]
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label={label}
        className={`press w-full flex items-center gap-2 bg-ink/80 border border-line hover:border-violeta/60 rounded-xl px-3.5 py-2.5 text-left text-[15px] text-white ${className}`}>
        {cur?.icon}<span className="flex-1 truncate">{cur?.label}</span><ChevronDown size={17} className="text-prata/60 shrink-0" />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={label}>
        <div className="stagger">
          {options.map((o, i) => {
            const on = String(o.value) === String(cur?.value)
            return (
              <button key={o.value} type="button" style={{ '--i': Math.min(i, 12) }} onClick={() => { onChange(o.value); setOpen(false) }}
                className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-left text-[15px] transition-colors ${on ? 'bg-violeta/15 text-white font-semibold' : 'text-prata/90 hover:bg-white/5'}`}>
                {o.icon}<span className="flex-1 truncate">{o.label}</span>{on && <Check size={18} className="text-violeta shrink-0" />}
              </button>
            )
          })}
        </div>
      </Sheet>
    </>
  )
}

// Indicador que desliza até a aba ativa.
export function useSlider(value, deps = []) {
  const wrap = useRef(null)
  const [box, setBox] = useState(null)
  useLayoutEffect(() => {
    const measure = () => {
      const el = wrap.current?.querySelector('[data-active="true"]')
      if (!el) return setBox(null)
      setBox({ left: el.offsetLeft, width: el.offsetWidth, top: el.offsetTop, height: el.offsetHeight })
      const p = wrap.current
      if (p.scrollWidth > p.clientWidth) {
        const target = el.offsetLeft - (p.clientWidth - el.offsetWidth) / 2
        p.scrollTo({ left: Math.max(0, target), behavior: reduced() ? 'auto' : 'smooth' })
      }
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [value, ...deps]) // eslint-disable-line react-hooks/exhaustive-deps
  return [wrap, box]
}

// Linhas de tabela que deslizam para a nova posição quando a classificação muda.
export function useFlip(keys) {
  const rows = useRef(new Map())
  const last = useRef(new Map())
  useLayoutEffect(() => {
    const next = new Map()
    rows.current.forEach((el, k) => { if (el) next.set(k, el.offsetTop) })
    if (!reduced()) {
      next.forEach((top, k) => {
        const before = last.current.get(k)
        const el = rows.current.get(k)
        if (before == null || !el || Math.abs(before - top) < 2) return
        el.style.transition = 'none'
        el.style.transform = `translateY(${before - top}px)`
        el.style.background = 'rgba(120,103,232,0.12)'
        requestAnimationFrame(() => {
          el.style.transition = 'transform 600ms cubic-bezier(.2,.7,.2,1), background-color 1200ms ease'
          el.style.transform = ''
          el.style.background = ''
        })
      })
    }
    last.current = next
  }, [keys])
  return (k) => (el) => { if (el) rows.current.set(k, el); else rows.current.delete(k) }
}
