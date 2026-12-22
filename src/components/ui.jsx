import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { ChevronRight, Shield } from 'lucide-react'
import { contrastText, fmtDate, fmtTime, initials } from '../lib/format'
import { clockText, elapsedSeconds, isDone, isLive, PHASE_LABEL, PHASE_SHORT, scoreOf, zoneOf } from '../lib/compute'
import { useServerNow } from '../lib/store'
import { Bump, CountUp, useFlip, useSlider } from './motion'

export function Crest({ team, size = 32, className = '' }) {
  if (!team) return <Shield className={`text-prata/35 shrink-0 ${className}`} style={{ width: size, height: size }} strokeWidth={1.4} />
  if (team.crest_url) return <img src={team.crest_url} alt={team.name} className={`object-contain shrink-0 ${className}`} style={{ width: size, height: size }} loading="lazy" />
  return (
    <div className={`rounded-full grid place-items-center font-display font-black italic shrink-0 ${className}`}
      style={{ width: size, height: size, background: team.color_primary, color: contrastText(team.color_primary), boxShadow: `inset 0 0 0 ${Math.max(2, size / 14)}px ${team.color_secondary}`, fontSize: size * 0.3 }}>
      {team.short_name}
    </div>
  )
}

// Enquadramento da foto do jogador: "x y zoom" (x e y em %, zoom de 1 a 2,5). Padrão puxado para cima, onde fica o rosto.
export function parsePhotoPos(pos) {
  const [a, b, c] = String(pos || '').trim().split(/\s+/).map(Number)
  return { x: Number.isFinite(a) ? a : 50, y: Number.isFinite(b) ? b : 22, z: Number.isFinite(c) && c >= 1 ? c : 1 }
}
export function photoStyle(pos) {
  const { x, y, z } = parsePhotoPos(pos)
  return { objectPosition: `${x}% ${y}%`, transformOrigin: `${x}% ${y}%`, transform: z !== 1 ? `scale(${z})` : undefined }
}

// Foto recortada (PNG com fundo transparente): acha o corpo e foca no rosto, sem precisar de ajuste manual.
const frameCache = new Map()
function autoFrame(url) {
  if (frameCache.has(url)) return frameCache.get(url)
  const key = `sc-frame2:${url}`
  let saved = null
  try { saved = localStorage.getItem(key) } catch { /* sem armazenamento */ }
  if (saved !== null) { const v = Promise.resolve(saved || null); frameCache.set(url, v); return v }
  const job = new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      try {
        const W = img.naturalWidth, H = img.naturalHeight, k = 96 / Math.max(W, H)
        const w = Math.max(8, Math.round(W * k)), h = Math.max(8, Math.round(H * k))
        const c = document.createElement('canvas'); c.width = w; c.height = h
        const ctx = c.getContext('2d', { willReadFrequently: true }); ctx.drawImage(img, 0, 0, w, h)
        const d = ctx.getImageData(0, 0, w, h).data
        let clear = 0, x0 = w, x1 = -1, y0 = h, y1 = -1
        for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
          const a = d[(yy * w + xx) * 4 + 3]
          if (a < 16) clear++
          else if (a > 100) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy }
        }
        let out = ''
        if (clear / (w * h) > 0.1 && x1 > x0 && y1 > y0) {
          const bw = x1 - x0 + 1, bh = y1 - y0 + 1, r = bh / bw
          // T: altura da janela que mostra cabeça e ombros (corpo inteiro, meio corpo ou só o rosto).
          const m = Math.min(w, h)
          const z = Math.min(2.2, Math.max(1, m / (r > 1.8 ? 0.3 * bh : r > 1.25 ? 0.55 * bh : 0.85 * bh)))
          const T = m / z
          let sx = 0, n = 0
          for (let yy = y0; yy < Math.min(y1, y0 + T * 0.5); yy++) for (let xx = x0; xx <= x1; xx++) if (d[(yy * w + xx) * 4 + 3] > 100) { sx += xx; n++ }
          const cx = n ? sx / n : x0 + bw / 2
          // A janela visível começa em pos × (tamanho − T): escolhe pos para a cabeça ficar no alto, com folga.
          const clamp = (v) => Math.min(1, Math.max(0, v))
          const fx = w - T > 0.5 ? clamp((cx - T / 2) / (w - T)) : 0.5
          const fy = h - T > 0.5 ? clamp((y0 - 0.08 * T) / (h - T)) : 0.5
          out = `${Math.round(fx * 100)} ${Math.round(fy * 100)} ${Math.round(z * 100) / 100}`
        }
        try { localStorage.setItem(key, out) } catch { /* ignora */ }
        resolve(out || null)
      } catch { resolve(null) }
    }
    img.onerror = () => resolve(null)
    img.src = url
  })
  frameCache.set(url, job)
  return job
}

function PlayerPhoto({ player }) {
  const manual = player.photo_pos
  const [auto, setAuto] = useState(null)
  useEffect(() => {
    if (manual || !/\.png($|\?)/i.test(player.photo_url)) return
    let live = true
    autoFrame(player.photo_url).then((v) => { if (live) setAuto(v) })
    return () => { live = false }
  }, [player.photo_url, manual])
  return <img src={player.photo_url} alt={player.name} className="w-full h-full object-cover" style={photoStyle(manual || auto)} loading="lazy" />
}

export function Avatar({ player, size = 40, ring, className = '' }) {
  const s = { width: size, height: size }
  if (player?.photo_url) return (
    <span style={{ ...s, boxShadow: ring ? `0 0 0 2px ${ring}` : undefined }} className={`inline-block rounded-full overflow-hidden bg-line shrink-0 ${className}`}>
      <PlayerPhoto player={player} />
    </span>
  )
  return (
    <div style={{ ...s, fontSize: size * 0.36, boxShadow: ring ? `0 0 0 2px ${ring}` : undefined }} className={`rounded-full grid place-items-center bg-gradient-to-br from-royal to-eletrico text-white font-semibold shrink-0 ${className}`}>
      {initials(player?.name || '?')}
    </div>
  )
}

export function Card({ children, className = '', ...rest }) {
  return <div className={`panel ${className}`} {...rest}>{children}</div>
}

const SHORT_LABEL = { 'Bayern de Munique': 'Bayern', 'Borussia Dortmund': 'Dortmund', 'Manchester City': 'Man. City', 'Manchester United': 'Man. United', 'Inter de Milão': 'Inter', 'Atlético de Madrid': 'Atlético' }
export const teamLabel = (t) => (t ? SHORT_LABEL[t.name] || t.name : '')

// Cartão com cabeçalho no estilo das centrais de resultado: ícone, título e atalho.
export function Panel({ icon: Icon, title, to, action = 'Ver todas', children, className = '', bodyClass = '' }) {
  return (
    <section className={`panel overflow-hidden ${className}`}>
      {title && (
        <div className="flex items-center gap-2 px-4 pt-4 pb-3">
          {Icon && <Icon size={18} className="text-violeta shrink-0" />}
          <h2 className="font-semibold text-white text-[17px] flex-1 truncate">{title}</h2>
          {to && <Link to={to} className="text-sm text-violeta shrink-0">{action}</Link>}
        </div>
      )}
      <div className={bodyClass}>{children}</div>
    </section>
  )
}

export function UnderTabs({ tabs, value, onChange, className = '' }) {
  const [wrap, box] = useSlider(value, [tabs.length])
  return (
    <div ref={wrap} role="tablist" className={`relative flex overflow-x-auto no-scrollbar border-b border-line/70 ${className}`}>
      {tabs.map((t) => (
        <button key={t.value} role="tab" aria-selected={value === t.value} data-active={value === t.value} onClick={() => onChange(t.value)}
          className={`px-4 py-2.5 text-sm whitespace-nowrap transition-colors duration-300 ${value === t.value ? 'text-white font-semibold' : 'text-prata/60 hover:text-prata'}`}>
          {t.label}
        </button>
      ))}
      {box && <span aria-hidden className="absolute bottom-0 h-[3px] rounded-full bg-gradient-to-r from-eletrico to-violeta shadow-[0_0_12px_rgba(120,103,232,.8)] transition-all duration-300 ease-[cubic-bezier(.2,.8,.2,1)]" style={{ left: box.left + 12, width: Math.max(16, box.width - 24) }} />}
    </div>
  )
}

// Linha centralizada: Mandante [escudo] VS [escudo] Visitante
export function MatchLine({ match, teamById, events, homeId, awayId, provisional = {}, meta }) {
  const hid = homeId ?? match.home_team_id, aid = awayId ?? match.away_team_id
  const h = teamById.get(hid), a = teamById.get(aid)
  const [gh, ga] = scoreOf({ ...match, home_team_id: hid, away_team_id: aid }, events)
  const live = isLive(match), done = isDone(match)
  const hasPens = match.pen_home != null && match.pen_away != null
  const side = (t, label, prov, right) => (
    <div className={`flex-1 min-w-0 flex items-center gap-2 ${right ? '' : 'justify-end'}`}>
      {right && <Crest team={t} size={30} />}
      <span className={`truncate text-[15px] ${t ? 'text-white' : 'text-prata/60 italic'} ${right ? '' : 'text-right'}`}>{t ? teamLabel(t) : (label || 'A definir')}{prov && <span className="text-prata/50">*</span>}</span>
      {!right && <Crest team={t} size={30} />}
    </div>
  )
  return (
    <Link to={`/partida/${match.id}`} className="press block px-3 py-3 hover:bg-white/[0.03]">
      <div className="text-[11px] text-center text-prata/55 mb-1.5 flex items-center justify-center gap-1.5">
        {live ? <LiveClock match={match} /> : meta}
      </div>
      <div className="flex items-center gap-2">
        {side(h, match.home_label, provisional.home, false)}
        <div className="w-16 shrink-0 text-center">
          {live || done ? (
            <span className={`font-display font-black text-xl tabular-nums ${live ? 'text-red-400' : 'text-white'}`}><Bump value={gh} /><span className="text-prata/40 mx-1">:</span><Bump value={ga} /></span>
          ) : <span className="chip-vs">VS</span>}
          {hasPens && <div className="text-[10px] text-prata/60">pên. {match.pen_home}–{match.pen_away}</div>}
        </div>
        {side(a, match.away_label, provisional.away, true)}
      </div>
    </Link>
  )
}

export function matchMeta(m) {
  const when = m.scheduled_at ? `${fmtDate(m.scheduled_at, { day: '2-digit', month: '2-digit' })} · ${fmtTime(m.scheduled_at)}` : 'A definir'
  const what = m.phase === 'grupos' ? `${m.round ?? '-'}ª rodada` : PHASE_LABEL[m.phase]
  return `${what} · ${isDone(m) ? 'Encerrado' : when}`
}

export function GroupsCard({ teams, groups }) {
  return (
    <div className="space-y-3">
      {groups.map((g) => (
        <Panel key={g} icon={Shield} title={`Grupo ${g}`}>
          <div className="grid grid-cols-4 gap-1 px-2 pb-4">
            {teams.filter((t) => t.group_label === g).map((t) => (
              <Link key={t.id} to={`/equipe/${t.id}`} className="press flex flex-col items-center gap-2 py-1 rounded-xl hover:bg-white/5">
                <Crest team={t} size={46} />
                <span className="text-[12px] text-prata/90 text-center leading-tight">{teamLabel(t)}</span>
              </Link>
            ))}
          </div>
        </Panel>
      ))}
    </div>
  )
}

export function SectionTitle({ children, to, action = 'Ver tudo', className = '' }) {
  return (
    <div className={`flex items-center justify-between mb-3 ${className}`}>
      <h2 className="font-display font-black italic uppercase tracking-tight text-lg text-white">{children}</h2>
      {to && <Link to={to} className="text-sm text-violeta flex items-center gap-0.5">{action}<ChevronRight size={16} /></Link>}
    </div>
  )
}

export function PageTitle({ children, sub }) {
  return (
    <div className="mb-5">
      <h1 className="font-display font-black italic uppercase tracking-tight text-[2rem] sm:text-4xl leading-none text-white">{children}</h1>
      {sub && <p className="text-prata/70 text-sm mt-1">{sub}</p>}
    </div>
  )
}

export function LiveDot({ className = '' }) {
  return <span className={`relative inline-flex w-2 h-2 ${className}`}><span className="absolute inset-0 rounded-full bg-red-500 animate-ping opacity-70" /><span className="relative w-2 h-2 rounded-full bg-red-500" /></span>
}

export function Tabs({ tabs, value, onChange, className = '' }) {
  const [wrap, box] = useSlider(value, [tabs.length])
  return (
    <div ref={wrap} role="tablist" className={`relative flex gap-2 overflow-x-auto no-scrollbar pb-1 ${className}`}>
      {box && <span aria-hidden className="absolute rounded-full bg-white shadow-[0_6px_24px_-6px_rgba(197,206,221,.55)] transition-all duration-300 ease-[cubic-bezier(.2,.8,.2,1)]" style={{ left: box.left, width: box.width, top: box.top, height: box.height }} />}
      {tabs.map((t) => (
        <button key={t.value} role="tab" aria-selected={value === t.value} data-active={value === t.value} onClick={() => onChange(t.value)}
          className={`relative z-[1] px-4 py-2 rounded-full text-sm whitespace-nowrap border transition-colors duration-300 ${value === t.value ? 'border-transparent text-midnight font-semibold' : 'bg-ink border-line text-prata/80'}`}>
          {t.label}
        </button>
      ))}
    </div>
  )
}

export function Empty({ children }) {
  return <div className="text-center text-prata/60 text-sm py-8 px-4">{children}</div>
}

export function Loading() {
  return (
    <div className="space-y-4 anim-fade" aria-busy="true" aria-label="Carregando">
      <div className="skeleton h-[300px] rounded-3xl" />
      <div className="skeleton h-28" />
      <div className="grid grid-cols-2 gap-3"><div className="skeleton h-24" /><div className="skeleton h-24" /></div>
      <div className="skeleton h-40" />
    </div>
  )
}

export function LiveClock({ match, compact }) {
  const live = isLive(match)
  const now = useServerNow(live && match.clock_running)
  if (match.status === 'intervalo') return <span className="text-amber-300 font-semibold">Intervalo</span>
  if (!live) return null
  const sec = elapsedSeconds(match, now)
  const half = (match.half_minutes || 10) * 60
  const over = sec > half
  return (
    <span className="inline-flex items-center gap-1.5 text-red-400 font-semibold tabular-nums">
      <LiveDot />{!compact && <span>{match.period === 2 ? '2º T' : '1º T'}</span>}
      <span>{over ? `${clockText(half)}+${Math.ceil((sec - half) / 60)}'` : clockText(sec)}</span>
      {!match.clock_running && <span className="text-prata/60 font-normal">(pausado)</span>}
    </span>
  )
}

export function TeamName({ team, label, provisional }) {
  if (team) return <span className="truncate">{team.name}{provisional && <span className="text-prata/50"> *</span>}</span>
  return <span className="truncate text-prata/60 italic">{label || 'A definir'}</span>
}

// Linha de partida no estilo das centrais de resultados.
export function MatchRow({ match, teamById, events, homeId, awayId, provisional = {} }) {
  const h = teamById.get(homeId ?? match.home_team_id), a = teamById.get(awayId ?? match.away_team_id)
  const [gh, ga] = scoreOf({ ...match, home_team_id: homeId ?? match.home_team_id, away_team_id: awayId ?? match.away_team_id }, events)
  const started = isDone(match) || isLive(match)
  const hasPens = match.pen_home != null && match.pen_away != null
  const hw = isDone(match) && (gh > ga || (gh === ga && hasPens && match.pen_home > match.pen_away))
  const aw = isDone(match) && (ga > gh || (gh === ga && hasPens && match.pen_away > match.pen_home))
  return (
    <Link to={`/partida/${match.id}`} className="press flex items-stretch gap-3 px-3 py-3 hover:bg-white/5 rounded-xl">
      <div className="w-14 shrink-0 text-center text-xs text-prata/70 flex flex-col justify-center leading-tight">
        {isLive(match) ? <LiveClock match={match} compact /> :
          isDone(match) ? <span className="text-prata/80">Fim</span> :
            match.scheduled_at ? <><span>{fmtDate(match.scheduled_at, { day: '2-digit', month: '2-digit' })}</span><span>{fmtTime(match.scheduled_at)}</span></> : <span>A definir</span>}
      </div>
      <div className="flex-1 min-w-0 flex flex-col gap-1.5 justify-center">
        <div className={`flex items-center gap-2 text-[15px] ${aw ? 'text-prata/60' : 'text-white'}`}>
          <Crest team={h} size={22} /><TeamName team={h} label={match.home_label} provisional={provisional.home} />
        </div>
        <div className={`flex items-center gap-2 text-[15px] ${hw ? 'text-prata/60' : 'text-white'}`}>
          <Crest team={a} size={22} /><TeamName team={a} label={match.away_label} provisional={provisional.away} />
        </div>
      </div>
      <div className="w-12 shrink-0 flex flex-col gap-1.5 justify-center items-end font-semibold tabular-nums text-[15px]">
        {started ? <>
          <span className={isLive(match) ? 'text-red-400' : aw ? 'text-prata/60' : 'text-white'}>{gh}{hasPens && <sup className="text-[10px] text-prata/70 ml-0.5">({match.pen_home})</sup>}</span>
          <span className={isLive(match) ? 'text-red-400' : hw ? 'text-prata/60' : 'text-white'}>{ga}{hasPens && <sup className="text-[10px] text-prata/70 ml-0.5">({match.pen_away})</sup>}</span>
        </> : <span className="text-[11px] text-prata/50 text-right">{match.phase === 'grupos' ? `R${match.round ?? '-'}` : PHASE_SHORT[match.phase]}</span>}
      </div>
    </Link>
  )
}

export function FormBadges({ form }) {
  const c = { V: 'bg-emerald-500', E: 'bg-slate-500', D: 'bg-red-500' }
  return (
    <div className="flex gap-1">
      {form.map((f, i) => <span key={i} className={`w-5 h-5 rounded-md text-[10px] font-bold grid place-items-center text-white ${c[f.r]}`}>{f.r}</span>)}
    </div>
  )
}

const ZONE = { semi: 'bg-emerald-400', quartas: 'bg-eletrico', fora: 'bg-red-500' }

export function StandingsTable({ table, format, compact, highlight }) {
  const flip = useFlip(table.map((r) => `${r.team.id}:${r.pos}`).join(','))
  return (
    <div className="overflow-x-auto no-scrollbar">
      <table className="w-full text-sm tabular-nums">
        <thead>
          <tr className="text-prata/60 text-xs">
            <th className="text-left font-normal py-2 pl-3 w-8">#</th>
            <th className="text-left font-normal py-2">Equipe</th>
            <th className="font-normal px-1.5">J</th>
            {!compact && <><th className="font-normal px-1.5">V</th><th className="font-normal px-1.5">E</th><th className="font-normal px-1.5">D</th><th className="font-normal px-1.5 hidden sm:table-cell">GP</th><th className="font-normal px-1.5 hidden sm:table-cell">GC</th></>}
            <th className="font-normal px-1.5">SG</th>
            {!compact && <th className="font-normal px-1.5 hidden sm:table-cell">%</th>}
            <th className="font-semibold px-2 text-white">Pts</th>
            {!compact && <th className="font-normal px-2 text-left hidden sm:table-cell">Últimos</th>}
          </tr>
        </thead>
        <tbody>
          {table.map((r) => {
            const z = zoneOf(r.pos, format)
            return (
              <tr key={r.team.id} ref={flip(r.team.id)} className={`border-t border-line/70 ${highlight === r.team.id ? 'bg-white/5' : ''}`}>
                <td className="py-2.5 pl-3 relative">
                  <span className={`absolute left-0 top-2 bottom-2 w-1 rounded-r ${ZONE[z]}`} />
                  <span className="text-prata/80">{r.pos}</span>
                </td>
                <td className="py-2.5">
                  <Link to={`/equipe/${r.team.id}`} className="flex items-center gap-2 min-w-0">
                    <Crest team={r.team} size={22} />
                    <span className="truncate max-w-[8.5rem] sm:max-w-none">{r.team.name}</span>
                    {r.live && <LiveDot />}
                  </Link>
                </td>
                <td className="text-center px-1.5">{r.J}</td>
                {!compact && <><td className="text-center px-1.5">{r.V}</td><td className="text-center px-1.5">{r.E}</td><td className="text-center px-1.5">{r.D}</td><td className="text-center px-1.5 hidden sm:table-cell">{r.GP}</td><td className="text-center px-1.5 hidden sm:table-cell">{r.GC}</td></>}
                <td className="text-center px-1.5">{r.SG > 0 ? `+${r.SG}` : r.SG}</td>
                {!compact && <td className="text-center px-1.5 text-prata/80 hidden sm:table-cell">{r.pct}</td>}
                <td className="text-center px-2 font-bold text-white"><Bump value={r.Pts} /></td>
                {!compact && <td className="px-2 hidden sm:table-cell"><FormBadges form={r.form} /></td>}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export function ZoneLegend({ format }) {
  const [qa, qb] = format?.quarters ?? [2, 7]
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-prata/70 px-3 py-3 border-t border-line/70">
      <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-400" />Semifinal direto (1º)</span>
      <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-eletrico" />Quartas ({qa}º ao {qb}º)</span>
      <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-red-500" />Eliminado ({qb + 1}º)</span>
    </div>
  )
}

export function Countdown({ target }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t) }, [])
  const diff = Math.max(0, Date.parse(target) - now)
  if (!diff) return null
  const d = Math.floor(diff / 86400000), h = Math.floor(diff / 3600000) % 24, m = Math.floor(diff / 60000) % 60, s = Math.floor(diff / 1000) % 60
  return (
    <div className="flex items-start gap-1.5">
      {[[d, 'Dias'], [h, 'Horas'], [m, 'Min'], [s, 'Seg']].map(([v, l], i) => (
        <div key={l} className="flex items-start gap-1.5">
          {i > 0 && <span className="font-display font-black text-2xl text-prata/40 leading-[2.1rem]">:</span>}
          <div className="text-center min-w-[2.6rem]">
            <div className="font-display font-black text-[2rem] leading-none tabular-nums text-white flex justify-center overflow-hidden">{String(v).padStart(2, '0').split('').map((c, j) => <span key={`${j}-${c}`} className="anim-roll inline-block">{c}</span>)}</div>
            <div className="text-[11px] text-prata/60 mt-1">{l}</div>
          </div>
        </div>
      ))}
    </div>
  )
}

export function StatTile({ label, value }) {
  return (
    <div className="bg-ink border border-line rounded-xl px-3 py-3 text-center">
      <div className="font-display font-black text-2xl text-white tabular-nums">{typeof value === 'number' ? <CountUp value={value} decimals={Number.isInteger(value) ? 0 : 2} /> : value}</div>
      <div className="text-[11px] uppercase tracking-wide text-prata/60 mt-0.5">{label}</div>
    </div>
  )
}
