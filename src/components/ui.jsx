import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { contrastText, fmtDate, fmtTime, initials } from '../lib/format'
import { clockText, elapsedSeconds, isDone, isLive, PHASE_SHORT, scoreOf, zoneOf } from '../lib/compute'
import { useServerNow } from '../lib/store'

export function Crest({ team, size = 32, className = '' }) {
  if (!team) return <div className={`rounded-full bg-line/60 border border-white/10 shrink-0 ${className}`} style={{ width: size, height: size }} />
  if (team.crest_url) return <img src={team.crest_url} alt={team.name} className={`object-contain shrink-0 ${className}`} style={{ width: size, height: size }} loading="lazy" />
  return (
    <div className={`rounded-full grid place-items-center font-display font-black italic shrink-0 ${className}`}
      style={{ width: size, height: size, background: team.color_primary, color: contrastText(team.color_primary), boxShadow: `inset 0 0 0 ${Math.max(2, size / 14)}px ${team.color_secondary}`, fontSize: size * 0.3 }}>
      {team.short_name}
    </div>
  )
}

export function Avatar({ player, size = 40, ring, className = '' }) {
  const s = { width: size, height: size }
  if (player?.photo_url) return <img src={player.photo_url} alt={player.name} style={{ ...s, boxShadow: ring ? `0 0 0 2px ${ring}` : undefined }} className={`rounded-full object-cover bg-line shrink-0 ${className}`} loading="lazy" />
  return (
    <div style={{ ...s, fontSize: size * 0.36, boxShadow: ring ? `0 0 0 2px ${ring}` : undefined }} className={`rounded-full grid place-items-center bg-gradient-to-br from-royal to-eletrico text-white font-semibold shrink-0 ${className}`}>
      {initials(player?.name || '?')}
    </div>
  )
}

export function Card({ children, className = '', ...rest }) {
  return <div className={`bg-card/90 border border-line rounded-2xl ${className}`} {...rest}>{children}</div>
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
      <h1 className="font-display font-black italic uppercase tracking-tight text-2xl sm:text-3xl text-white">{children}</h1>
      {sub && <p className="text-prata/70 text-sm mt-1">{sub}</p>}
    </div>
  )
}

export function LiveDot({ className = '' }) {
  return <span className={`relative inline-flex w-2 h-2 ${className}`}><span className="absolute inset-0 rounded-full bg-red-500 animate-ping opacity-70" /><span className="relative w-2 h-2 rounded-full bg-red-500" /></span>
}

export function Tabs({ tabs, value, onChange, className = '' }) {
  return (
    <div className={`flex gap-2 overflow-x-auto no-scrollbar pb-1 ${className}`}>
      {tabs.map((t) => (
        <button key={t.value} onClick={() => onChange(t.value)}
          className={`px-4 py-2 rounded-full text-sm whitespace-nowrap border transition ${value === t.value ? 'bg-white text-midnight border-white font-semibold' : 'bg-ink border-line text-prata/80'}`}>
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
    <div className="min-h-[60vh] grid place-items-center">
      <img src="./logo.png" alt="" className="w-24 h-24 animate-pulse" />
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
    <Link to={`/partida/${match.id}`} className="flex items-stretch gap-3 px-3 py-3 hover:bg-white/5 rounded-xl transition">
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
              <tr key={r.team.id} className={`border-t border-line/70 ${highlight === r.team.id ? 'bg-white/5' : ''}`}>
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
                <td className="text-center px-2 font-bold text-white">{r.Pts}</td>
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
    <div className="grid grid-cols-4 gap-2 max-w-sm">
      {[[d, 'dias'], [h, 'horas'], [m, 'min'], [s, 'seg']].map(([v, l]) => (
        <div key={l} className="bg-midnight/60 border border-white/10 rounded-xl py-2 text-center">
          <div className="font-display font-black text-2xl tabular-nums text-white">{String(v).padStart(2, '0')}</div>
          <div className="text-[10px] uppercase tracking-widest text-prata/60">{l}</div>
        </div>
      ))}
    </div>
  )
}

export function StatTile({ label, value }) {
  return (
    <div className="bg-ink border border-line rounded-xl px-3 py-3 text-center">
      <div className="font-display font-black text-2xl text-white tabular-nums">{value}</div>
      <div className="text-[11px] uppercase tracking-wide text-prata/60 mt-0.5">{label}</div>
    </div>
  )
}
