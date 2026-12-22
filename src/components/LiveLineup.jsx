import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDown, ArrowUp, ChevronRight } from 'lucide-react'
import { Avatar, Card, Crest } from './ui'
import { Grow, Sheet } from './motion'
import { eventMinute } from '../lib/compute'
import { formationSlots, fmtNota, notaColor, SLOT_ROLE_LABEL, STAT_ROWS, matchStats } from '../lib/live'

// Nota no quadradinho colorido; pula quando muda durante o jogo.
export function NotaBadge({ value, big = false, decimals = 1, className = '' }) {
  const prev = useRef(value)
  const [n, setN] = useState(0)
  useEffect(() => { if (prev.current !== value) { prev.current = value; setN((x) => x + 1) } }, [value])
  return (
    <span key={n} className={`inline-grid place-items-center rounded-[5px] font-display font-black text-white tabular-nums leading-none transition-colors duration-500 ${big ? 'text-2xl min-w-[3.6rem] h-11 px-2' : 'text-[12px] min-w-[2.15rem] h-[18px] px-1'} ${n ? 'anim-bump' : ''} ${className}`}
      style={{ background: notaColor(value) }}>
      {fmtNota(value, decimals)}
    </span>
  )
}

function Shirt({ team, size = 22 }) {
  const a = team?.color_primary || '#4238D1', b = team?.color_secondary || '#FFFFFF'
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 2.5 4 4.5 1.5 9l3.2 1.8L6.5 9v12.5h11V9l1.8 1.8L22.5 9 20 4.5l-4-2c-.6 1.5-2.1 2.4-4 2.4s-3.4-.9-4-2.4Z" fill={a} stroke="rgba(255,255,255,.35)" strokeWidth=".8" />
      <path d="M8 2.5c.6 1.5 2.1 2.4 4 2.4s3.4-.9 4-2.4" fill="none" stroke={b} strokeWidth="1.4" />
    </svg>
  )
}

function TeamBar({ team, avg, formation, show, hasLineup }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <Crest team={team} size={30} />
      <span className="text-white font-semibold truncate">{team?.name || 'A definir'}</span>
      {show && avg != null && (
        <span className="flex items-center gap-1.5 shrink-0">
          <span className="w-3.5 h-3.5 rounded-[3px]" style={{ background: notaColor(avg) }} />
          <span className="font-display font-black text-white text-lg tabular-nums">{avg.toFixed(2)}</span>
        </span>
      )}
      {hasLineup && (
        <span className="ml-auto flex flex-col items-center shrink-0">
          <span className="text-[13px] font-bold text-white tabular-nums leading-none mb-1">{formation}</span>
          <Shirt team={team} />
        </span>
      )}
    </div>
  )
}

function PitchLines() {
  return (
    <svg viewBox="0 0 300 570" className="absolute inset-0 w-full h-full" preserveAspectRatio="none" aria-hidden="true">
      <g fill="none" stroke="rgba(197,206,221,.16)" strokeWidth="2">
        <rect x="6" y="4" width="288" height="562" rx="3" />
        <line x1="6" y1="285" x2="294" y2="285" />
        <circle cx="150" cy="285" r="40" />
        <rect x="80" y="4" width="140" height="62" />
        <rect x="118" y="4" width="64" height="22" />
        <rect x="80" y="504" width="140" height="62" />
        <rect x="118" y="544" width="64" height="22" />
      </g>
    </svg>
  )
}

function PitchPlayer({ p, player, roster, x, y, ratings, show, onOpen }) {
  const g = p.counts.gol || 0, a = p.counts.assist || 0, yc = p.counts.amarelo || 0, rc = p.counts.vermelho || 0
  const r = ratings.get(p.pid)
  return (
    <button type="button" onClick={() => onOpen(p.pid)} className="absolute -translate-x-1/2 -translate-y-1/2 w-[23%] flex flex-col items-center press transition-[left,top] duration-500"
      style={{ left: `${x}%`, top: `${y}%` }}>
      <span className="relative anim-pop">
        <Avatar player={player} size={44} ring="rgba(255,255,255,.18)" />
        {(yc > 0 || rc > 0) && <span className={`absolute -top-0.5 -left-1 w-2.5 h-3.5 rounded-[2px] shadow ${rc ? 'bg-red-600' : 'bg-yellow-400'}`} />}
        {g > 0 && <span className="absolute -top-1.5 -right-2 flex items-center rounded-full bg-white pl-0.5 pr-1 h-4 shadow text-[10px] font-bold text-midnight leading-none"><span className="text-[11px]">⚽</span>{g > 1 ? g : ''}</span>}
        {a > 0 && <span className="absolute top-3 -right-3 flex items-center rounded-full bg-white px-0.5 h-4 shadow text-[10px] font-bold text-midnight leading-none"><span className="text-[10px]">👟</span>{a > 1 ? a : ''}</span>}
        {p.ins.length > 0 && <span className="absolute top-3 -left-3 w-4 h-4 rounded-full bg-emerald-600 grid place-items-center shadow"><ArrowUp size={11} className="text-white" strokeWidth={3} /></span>}
        {show && r && <span className="absolute left-1/2 -translate-x-1/2 -bottom-2"><NotaBadge value={r.value} /></span>}
      </span>
      <span className="mt-2.5 max-w-full truncate text-[11px] leading-tight font-semibold text-white drop-shadow">
        {roster?.number != null && <span className="text-prata/55 mr-0.5">{roster.number}</span>}{roster?.is_captain ? '(c) ' : ''}{player?.name}
      </span>
    </button>
  )
}

// Campo com os dois times (mandante em cima, visitante embaixo), estilo Sofascore.
export function LiveLineup({ m, ed, live, show, homeId, awayId }) {
  const [open, setOpen] = useState(null)
  const home = ed.teamById.get(homeId), away = ed.teamById.get(awayId)
  const rosterOf = (pid) => ed.rosters.find((r) => r.player_id === pid)
  const sides = [[homeId, true], [awayId, false]]
  const onField = []
  for (const [tid, top] of sides) {
    const T = live.teams[tid]
    if (!T) continue
    const slots = new Map(formationSlots(T.formation).map((s) => [s.slot, s]))
    for (const [slot, pid] of T.field) {
      const s = slots.get(slot); const p = live.players.get(pid)
      if (!s || !p) continue
      onField.push({ p, x: s.x, y: top ? s.y / 2 : 100 - s.y / 2 })
    }
  }
  const T0 = live.teams[homeId], T1 = live.teams[awayId]
  return (
    <div className="space-y-3">
      <Card className="p-0 overflow-hidden">
        <TeamBar team={home} avg={live.avg[homeId]} formation={T0?.formation} show={show} hasLineup={T0?.hasLineup} />
        <div className="relative mx-2 aspect-[10/19] rounded-xl overflow-hidden select-none"
          style={{ background: 'repeating-linear-gradient(180deg,#0b1430 0 7.14%,#0d1836 7.14% 14.28%)' }}>
          <PitchLines />
          {!T0?.hasLineup && <p className="absolute inset-x-0 top-[22%] text-center text-xs text-prata/50">Escalação ainda não divulgada</p>}
          {!T1?.hasLineup && <p className="absolute inset-x-0 bottom-[22%] text-center text-xs text-prata/50">Escalação ainda não divulgada</p>}
          {onField.map(({ p, x, y }) => (
            <PitchPlayer key={p.pid} p={p} player={ed.playerById.get(p.pid)} roster={rosterOf(p.pid)} x={x} y={y} ratings={live.ratings} show={show} onOpen={setOpen} />
          ))}
        </div>
        <TeamBar team={away} avg={live.avg[awayId]} formation={T1?.formation} show={show} hasLineup={T1?.hasLineup} />
      </Card>

      <Bench m={m} ed={ed} live={live} show={show} sides={[homeId, awayId]} onOpen={setOpen} />

      <p className="text-[11px] text-prata/50 text-center leading-relaxed px-4">
        {live.started ? 'Mostra quem está em campo agora. ' : ''}Toque num jogador para ver{show ? ' como a nota foi calculada' : ' os lances dele'}.
        {show && live.started ? ' Todo mundo começa com 6 e cada lance soma ou tira.' : ''}
      </p>

      <PlayerSheet pid={open} onClose={() => setOpen(null)} m={m} ed={ed} live={live} show={show} />
    </div>
  )
}

function subText(p, m) {
  const ins = p.ins.map((e) => `${eventMinute(e, m)}'`), outs = p.outs.map((e) => `${eventMinute(e, m)}'`)
  const parts = []
  if (ins.length) parts.push(`entrou ${ins.join(', ')}`)
  if (outs.length) parts.push(`saiu ${outs.join(', ')}`)
  return parts.join(' · ')
}

function Bench({ m, ed, live, show, sides, onOpen }) {
  const rosterOf = (pid) => ed.rosters.find((r) => r.player_id === pid)
  return (
    <Card className="p-0 overflow-hidden">
      <div className="grid grid-cols-2 divide-x divide-line/70">
        {sides.map((tid) => {
          const team = ed.teamById.get(tid)
          const T = live.teams[tid]
          const onIds = new Set(T ? [...T.field.values()] : [])
          const list = [...live.players.values()].filter((p) => p.team === tid && !onIds.has(p.pid) && (p.listed || p.played))
            .sort((a, b) => (b.played - a.played) || ((rosterOf(a.pid)?.number ?? 99) - (rosterOf(b.pid)?.number ?? 99)))
          return (
            <div key={tid || 'x'} className="min-w-0">
              <div className="flex items-center gap-2 px-3 py-2.5 border-b border-line/70">
                <Crest team={team} size={18} /><span className="text-xs text-prata/70 truncate">Banco · {team?.short_name || team?.name}</span>
              </div>
              {list.length === 0 && <p className="px-3 py-3 text-xs text-prata/45">Ninguém no banco</p>}
              {list.map((p) => {
                const pl = ed.playerById.get(p.pid); const r = live.ratings.get(p.pid)
                const t = subText(p, m)
                return (
                  <button key={p.pid} type="button" onClick={() => onOpen(p.pid)} className="press w-full flex items-center gap-2 px-3 py-2 text-left hover:bg-white/5">
                    <span className="relative shrink-0">
                      <Avatar player={pl} size={30} />
                      {p.outs.length > 0 && <span className="absolute -bottom-0.5 -left-1 w-3.5 h-3.5 rounded-full bg-red-600 grid place-items-center"><ArrowDown size={9} className="text-white" strokeWidth={3} /></span>}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-[13px] text-white truncate leading-tight">{pl?.name || 'Jogador'}</span>
                      <span className="block text-[10.5px] text-prata/55 truncate">{t || (p.played ? 'jogou' : live.started ? 'não entrou' : 'reserva')}</span>
                    </span>
                    {show && live.started && (r ? <NotaBadge value={r.value} /> : <span className="text-xs text-prata/40 w-8 text-center">–</span>)}
                  </button>
                )
              })}
            </div>
          )
        })}
      </div>
    </Card>
  )
}

function PlayerSheet({ pid, onClose, m, ed, live, show }) {
  const p = pid ? live.players.get(pid) : null
  const pl = pid ? ed.playerById.get(pid) : null
  const roster = pid ? ed.rosters.find((r) => r.player_id === pid) : null
  const team = p ? ed.teamById.get(p.team) : null
  const r = pid ? live.ratings.get(pid) : null
  const T = p ? live.teams[p.team] : null
  const slot = p && T && p.slot != null ? formationSlots(T.formation).find((s) => s.slot === p.slot) : null
  const status = !p ? '' : [p.started ? 'Começou jogando' : null, subText(p, m)].filter(Boolean).join(' · ') || (live.started ? 'Não entrou' : 'No banco')
  const sign = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(2).replace(/0$/, '')
  return (
    <Sheet open={!!p} onClose={onClose} title={null}>
      {p && (
        <div className="px-3 pb-1">
          <div className="flex items-center gap-3">
            <Avatar player={pl} size={64} ring="rgba(255,255,255,.2)" />
            <div className="flex-1 min-w-0">
              <p className="text-white font-semibold text-lg leading-tight truncate">{pl?.name}</p>
              <p className="text-xs text-prata/70 flex items-center gap-1 mt-0.5"><Crest team={team} size={14} /><span className="truncate">{team?.name}{slot ? ` · ${SLOT_ROLE_LABEL[slot.role]}` : ''}{roster?.number != null ? ` · nº ${roster.number}` : ''}</span></p>
              <p className="text-[11px] text-prata/55 mt-0.5">{status}</p>
            </div>
            {show && r && <NotaBadge value={r.value} big />}
          </div>

          {live.started && (
            <div className="mt-4 rounded-2xl border border-line/80 bg-midnight/50 divide-y divide-line/60">
              <p className="px-4 py-2.5 text-xs text-prata/60">{show ? 'Como a nota foi calculada' : 'Lances na partida'}</p>
              {show && r && <Row label="Nota inicial" value={r.base.toFixed(1)} />}
              {(r?.parts || []).map((x) => <Row key={x.key} label={`${x.label}${x.n > 1 ? ` × ${x.n}` : ''}`} value={show ? sign(x.pts) : `${x.n}`} tone={x.pts > 0 ? 'up' : 'down'} />)}
              {r && r.parts.length === 0 && <p className="px-4 py-2.5 text-sm text-prata/60">Nenhum lance registrado ainda.</p>}
              {!r && <p className="px-4 py-2.5 text-sm text-prata/60">Não entrou em campo.</p>}
              {show && r && (
                <div className="flex items-center px-4 py-3">
                  <span className="flex-1 text-sm text-white font-semibold">Nota{r.limit ? ` (chegou no ${r.limit})` : ''}</span>
                  <NotaBadge value={r.value} />
                </div>
              )}
            </div>
          )}

          <Link to={`/jogador/${pid}`} onClick={onClose} className="mt-3 flex items-center justify-center gap-1 rounded-2xl border border-line py-3 text-sm text-white press">Ver perfil do jogador<ChevronRight size={16} /></Link>
        </div>
      )}
    </Sheet>
  )
}

function Row({ label, value, tone }) {
  return (
    <div className="flex items-center px-4 py-2.5 text-sm">
      <span className="flex-1 text-prata/85">{label}</span>
      <span className={`tabular-nums font-semibold ${tone === 'up' ? 'text-emerald-400' : tone === 'down' ? 'text-orange-400' : 'text-white'}`}>{value}</span>
    </div>
  )
}

// Estatísticas da partida em barras, só com o que foi lançado.
export function MatchStats({ m, ed, live, show, homeId, awayId }) {
  const s = matchStats({ ...m, home_team_id: homeId, away_team_id: awayId }, ed.events)
  const H = s[homeId], A = s[awayId]
  const rows = STAT_ROWS.filter(([k]) => k === 'gols' || k === 'finalizacoes' || H[k] + A[k] > 0)
  const any = STAT_ROWS.some(([k]) => H[k] + A[k] > 0)
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-4">
        <Crest team={ed.teamById.get(homeId)} size={26} />
        <span className="text-sm text-white font-semibold">Visão geral da partida</span>
        <Crest team={ed.teamById.get(awayId)} size={26} />
      </div>
      {!any && !show ? <p className="text-sm text-prata/60 text-center py-4">Os números aparecem quando a organização lançar os lances.</p> : (
        <div className="space-y-4">
          {show && live.avg[homeId] != null && live.avg[awayId] != null && (
            <div className="flex items-center justify-between">
              <NotaBadge value={live.avg[homeId]} decimals={2} /><span className="text-sm text-prata/80">Média de notas</span><NotaBadge value={live.avg[awayId]} decimals={2} />
            </div>
          )}
          {rows.map(([k, label]) => {
            const h = H[k], a = A[k], t = h + a
            return (
              <div key={k}>
                <div className="flex items-center justify-between text-sm">
                  <span className={`tabular-nums font-semibold ${h > a ? 'text-white' : 'text-prata/70'}`}>{h}</span>
                  <span className="text-prata/80">{label}</span>
                  <span className={`tabular-nums font-semibold ${a > h ? 'text-white' : 'text-prata/70'}`}>{a}</span>
                </div>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  <div className="h-1.5 rounded-full bg-white/[.07] overflow-hidden flex justify-end"><Grow pct={t ? (h / t) * 100 : 0} className="rounded-full" style={{ background: '#D9A93E', opacity: h >= a ? 1 : 0.45 }} /></div>
                  <div className="h-1.5 rounded-full bg-white/[.07] overflow-hidden"><Grow pct={t ? (a / t) * 100 : 0} className="rounded-full" style={{ background: '#7867E8', opacity: a >= h ? 1 : 0.45 }} /></div>
                </div>
              </div>
            )
          })}
        </div>
      )}
      <p className="text-[11px] text-prata/45 mt-4">Contagem dos lances lançados pela organização durante o jogo. Finalizações no gol incluem os gols.</p>
    </Card>
  )
}
