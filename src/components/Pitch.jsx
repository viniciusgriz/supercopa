import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Avatar } from './ui'

const BASE = { goleiro: [50, 88], fixo: [50, 70], meio: [50, 48], pivo: [50, 22] }

// Posições padrão quando o admin ainda não arrastou ninguém.
export function autoPlace(list) {
  const byRole = {}
  for (const it of list) (byRole[it.role] ||= []).push(it)
  return list.map((it) => {
    if (it.x != null && it.y != null) return it
    const same = byRole[it.role] || [it]
    const i = same.indexOf(it)
    if (it.role === 'ala') {
      const y = 50 - Math.floor(i / 2) * 6
      return { ...it, x: i % 2 === 0 ? 17 : 83, y }
    }
    const [bx, by] = BASE[it.role] || [50, 50]
    const n = same.length
    const x = n === 1 ? bx : 25 + (50 * i) / (n - 1)
    return { ...it, x, y: by }
  })
}

export default function Pitch({ items, color = '#4238D1', editable, onMove, linkPlayers = true, className = '' }) {
  const ref = useRef(null)
  const [drag, setDrag] = useState(null)
  const placed = autoPlace(items.filter((i) => i.role !== 'reserva'))

  const pos = (e) => {
    const r = ref.current.getBoundingClientRect()
    const x = Math.min(95, Math.max(5, ((e.clientX - r.left) / r.width) * 100))
    const y = Math.min(95, Math.max(5, ((e.clientY - r.top) / r.height) * 100))
    return { x, y }
  }

  return (
    <div ref={ref} className={`relative w-full aspect-[3/4] max-w-md mx-auto rounded-2xl overflow-hidden select-none touch-none ${className}`}
      style={{ background: 'repeating-linear-gradient(180deg,#0f5132 0 10%,#11603b 10% 20%)' }}
      onPointerMove={(e) => { if (drag) setDrag({ ...drag, ...pos(e) }) }}
      onPointerUp={() => { if (drag) { onMove?.(drag.id, Math.round(drag.x), Math.round(drag.y)); setDrag(null) } }}
      onPointerLeave={() => setDrag(null)}>
      <svg viewBox="0 0 300 400" className="absolute inset-0 w-full h-full" preserveAspectRatio="none">
        <g fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2">
          <rect x="8" y="8" width="284" height="384" rx="4" />
          <line x1="8" y1="200" x2="292" y2="200" />
          <circle cx="150" cy="200" r="36" />
          <path d="M95 8 v42 a55 55 0 0 0 110 0 v-42" />
          <path d="M95 392 v-42 a55 55 0 0 1 110 0 v42" />
          <rect x="125" y="2" width="50" height="6" />
          <rect x="125" y="392" width="50" height="6" />
        </g>
      </svg>
      {placed.map((it) => {
        const p = drag?.id === it.player.id ? drag : it
        const body = (
          <div className="flex flex-col items-center gap-0.5 w-20">
            <div className="relative">
              <Avatar player={it.player} size={44} ring={it.role === 'goleiro' ? '#FDE100' : color} />
              {it.number != null && <span className="absolute -bottom-1 -right-1 text-[10px] bg-midnight text-white rounded-full w-5 h-5 grid place-items-center border border-white/20">{it.number}</span>}
              {it.badge && <span className="absolute -top-1 -right-2">{it.badge}</span>}
            </div>
            <span className="text-[11px] leading-tight text-white text-center font-semibold drop-shadow bg-black/35 rounded px-1 max-w-full truncate">{it.player.name}</span>
          </div>
        )
        return (
          <div key={it.player.id} className={`absolute -translate-x-1/2 -translate-y-1/2 ${editable ? 'cursor-grab active:cursor-grabbing' : ''}`}
            style={{ left: `${p.x}%`, top: `${p.y}%` }}
            onPointerDown={editable ? (e) => { e.preventDefault(); setDrag({ id: it.player.id, x: p.x, y: p.y }) } : undefined}>
            {editable || !linkPlayers ? body : <Link to={`/jogador/${it.player.id}`}>{body}</Link>}
          </div>
        )
      })}
    </div>
  )
}
