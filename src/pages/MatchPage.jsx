import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, MapPin, Star, CirclePlay } from 'lucide-react'
import { useData, useEdition } from '../lib/store'
import { bracket, eventMinute, isDone, isLive, PHASE_LABEL, ROLE_LABEL, scoreOf } from '../lib/compute'
import { fmtDateTime, youtubeId } from '../lib/format'
import { Avatar, Card, Crest, Empty, LiveClock, MatchRow, Tabs, TeamName } from '../components/ui'
import Pitch from '../components/Pitch'
import { Bump } from '../components/motion'

const ICON = { gol: '⚽', gol_contra: '⚽', amarelo: '🟨', vermelho: '🟥' }

export default function MatchPage() {
  const { id } = useParams()
  const { data } = useData()
  const m = data.matches.find((x) => x.id === id)
  const ed = useEdition(m?.edition_id)
  const [tab, setTab] = useState('resumo')
  const b = useMemo(() => (m ? bracket({ matches: ed.matches, table: ed.table, events: ed.events }).find((x) => x.match.id === m.id) : null), [m, ed])
  if (!m) return <Empty>Partida não encontrada.</Empty>

  const homeId = m.home_team_id || b?.home.teamId, awayId = m.away_team_id || b?.away.teamId
  const home = ed.teamById.get(homeId), away = ed.teamById.get(awayId)
  const mm = { ...m, home_team_id: homeId, away_team_id: awayId }
  const [gh, ga] = scoreOf(mm, ed.events)
  const evs = ed.events.filter((e) => e.match_id === m.id).sort((a, b2) => a.period - b2.period || a.second - b2.second || a.created_at.localeCompare(b2.created_at))
  const started = isDone(m) || isLive(m)
  const motm = m.motm_player_id ? ed.playerById.get(m.motm_player_id) : null
  const yt = youtubeId(m.youtube_url || '')

  return (
    <div className="space-y-5">
      <Link to="/partidas" className="inline-flex items-center gap-1 text-sm text-prata/70"><ArrowLeft size={16} />Partidas</Link>
      <Card className="p-5 relative overflow-hidden">
        <div className="absolute inset-0 opacity-25 pointer-events-none" style={{ background: `linear-gradient(90deg, ${home?.color_primary || '#10265D'}55, transparent 45%, transparent 55%, ${away?.color_primary || '#10265D'}55)` }} />
        <div className="relative text-center text-xs text-prata/70 mb-4">{PHASE_LABEL[m.phase]}{m.round ? ` · Rodada ${m.round}` : ''}{m.code && m.phase !== 'grupos' ? ` · ${m.code}` : ''}</div>
        <div className="relative grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <Link to={home ? `/equipe/${home.id}` : '#'} className="flex flex-col items-center gap-2 text-center min-w-0">
            <Crest team={home} size={64} />
            <span className="text-white font-semibold text-sm leading-tight"><TeamName team={home} label={m.home_label} provisional={!m.home_team_id && b?.home.provisional} /></span>
          </Link>
          <div className="text-center px-2">
            {started ? (
              <div className={`font-display font-black text-5xl tabular-nums ${isLive(m) ? 'text-white' : 'text-white'}`}><Bump value={gh} /><span className="text-prata/40 mx-2">:</span><Bump value={ga} /></div>
            ) : <div className="font-display font-black text-3xl text-prata/50">VS</div>}
            {m.pen_home != null && m.pen_away != null && <div className="text-xs text-prata/80 mt-1">Pênaltis {m.pen_home} × {m.pen_away}</div>}
            <div className="mt-2 text-sm">
              {isLive(m) ? <LiveClock match={m} /> : isDone(m) ? <span className="px-2.5 py-1 rounded-full bg-white/10 text-prata text-xs">Encerrado</span> :
                m.status === 'adiado' ? <span className="text-amber-300 text-xs">Adiado</span> : <span className="text-prata/70 text-xs">{fmtDateTime(m.scheduled_at)}</span>}
            </div>
          </div>
          <Link to={away ? `/equipe/${away.id}` : '#'} className="flex flex-col items-center gap-2 text-center min-w-0">
            <Crest team={away} size={64} />
            <span className="text-white font-semibold text-sm leading-tight"><TeamName team={away} label={m.away_label} provisional={!m.away_team_id && b?.away.provisional} /></span>
          </Link>
        </div>
        {evs.some((e) => e.type === 'gol' || e.type === 'gol_contra') && (
          <div className="relative grid grid-cols-2 gap-4 mt-4 text-xs text-prata/80">
            {[homeId, awayId].map((tid, i) => (
              <div key={i} className={i ? 'text-right' : ''}>
                {evs.filter((e) => (e.type === 'gol' || e.type === 'gol_contra') && e.team_id === tid).map((e) => (
                  <div key={e.id}>{ed.playerById.get(e.player_id)?.name || 'Gol'}{e.type === 'gol_contra' ? ' (contra)' : ''} {eventMinute(e, m)}'</div>
                ))}
              </div>
            ))}
          </div>
        )}
      </Card>

      {motm && (
        <Link to={`/jogador/${motm.id}`}>
          <Card className="p-4 flex items-center gap-3 border-amber-400/40">
            <Avatar player={motm} size={48} ring="#F5C542" />
            <div className="flex-1"><p className="text-[11px] uppercase tracking-widest text-amber-300 flex items-center gap-1"><Star size={12} />Craque da partida</p><p className="text-white font-semibold">{motm.name}</p></div>
          </Card>
        </Link>
      )}

      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'resumo', label: 'Resumo' }, { value: 'escalacoes', label: 'Escalações' }, { value: 'info', label: 'Informações' }]} />

      {tab === 'resumo' && (
        <Card className="p-4">
          {evs.length === 0 ? <Empty>{started ? 'Nenhum lance registrado ainda.' : 'A linha do tempo aparece quando a partida começar.'}</Empty> : (
            <ol className="space-y-1">
              {evs.map((e, i) => {
                const side = e.type === 'gol' || e.type === 'gol_contra' ? e.team_id : ed.rosters.find((r) => r.player_id === e.player_id)?.team_id ?? e.team_id
                const left = side === homeId
                const p = ed.playerById.get(e.player_id), as = ed.playerById.get(e.assist_player_id)
                const newPeriod = i === 0 || evs[i - 1].period !== e.period
                return (
                  <li key={e.id}>
                    {newPeriod && <div className="text-center text-[11px] uppercase tracking-widest text-prata/50 py-2">{e.period === 2 ? '2º tempo' : '1º tempo'}</div>}
                    <div className={`flex items-center gap-3 ${left ? '' : 'flex-row-reverse text-right'}`}>
                      <span className="w-10 text-center text-xs font-semibold text-prata/70 tabular-nums">{eventMinute(e, m)}'</span>
                      <span className="text-lg">{ICON[e.type]}</span>
                      <div className="min-w-0">
                        <p className="text-white text-sm">{p ? <Link to={`/jogador/${p.id}`}>{p.name}</Link> : 'Jogador'}{e.type === 'gol_contra' && <span className="text-prata/60"> (gol contra)</span>}</p>
                        {as && <p className="text-xs text-prata/60">Assistência: <Link to={`/jogador/${as.id}`}>{as.name}</Link></p>}
                        {e.note && <p className="text-xs text-prata/50">{e.note}</p>}
                      </div>
                    </div>
                  </li>
                )
              })}
              {isDone(m) && <li className="text-center text-[11px] uppercase tracking-widest text-prata/50 pt-3">Fim de jogo</li>}
            </ol>
          )}
        </Card>
      )}

      {tab === 'escalacoes' && <Lineups match={m} ed={ed} homeId={homeId} awayId={awayId} />}

      {tab === 'info' && (
        <div className="space-y-4">
          <Card className="p-4 space-y-2 text-sm">
            <p><span className="text-prata/60">Fase:</span> <span className="text-white">{PHASE_LABEL[m.phase]}{m.round ? ` · Rodada ${m.round}` : ''}</span></p>
            <p><span className="text-prata/60">Data e horário:</span> <span className="text-white">{fmtDateTime(m.scheduled_at)}</span></p>
            <p className="flex items-center gap-1"><MapPin size={14} className="text-prata/60" /><span className="text-white">{m.venue || ed.edition?.venue || 'Local a definir'}</span></p>
            {m.half_minutes && <p><span className="text-prata/60">Duração:</span> <span className="text-white">2 tempos de {m.half_minutes} min</span></p>}
          </Card>
          {m.youtube_url && (
            <Card className="overflow-hidden">
              {yt ? <iframe className="w-full aspect-video" src={`https://www.youtube.com/embed/${yt}`} title="Transmissão" allowFullScreen /> : null}
              <a href={m.youtube_url} target="_blank" rel="noreferrer" className="flex items-center gap-2 p-4 text-white"><CirclePlay className="text-red-500" />Assistir no YouTube</a>
            </Card>
          )}
          <HeadToHead match={m} home={home} away={away} />
        </div>
      )}
    </div>
  )
}

function Lineups({ match, ed, homeId, awayId }) {
  const [side, setSide] = useState('home')
  const tid = side === 'home' ? homeId : awayId
  const team = ed.teamById.get(tid)
  const list = ed.matchPlayers.filter((mp) => mp.match_id === match.id && mp.team_id === tid)
  const items = list.map((mp) => ({ player: ed.playerById.get(mp.player_id), role: mp.role, x: mp.x, y: mp.y, number: ed.rosters.find((r) => r.player_id === mp.player_id)?.number })).filter((i) => i.player)
  const reserves = items.filter((i) => i.role === 'reserva')
  return (
    <div className="space-y-3">
      <Tabs value={side} onChange={setSide} tabs={[{ value: 'home', label: ed.teamById.get(homeId)?.name || 'Mandante' }, { value: 'away', label: ed.teamById.get(awayId)?.name || 'Visitante' }]} />
      {items.length === 0 ? <Empty>Escalação ainda não confirmada pela organização.</Empty> : (
        <>
          <Pitch items={items} color={team?.color_primary} />
          {reserves.length > 0 && (
            <Card className="p-4">
              <p className="text-xs uppercase tracking-widest text-prata/60 mb-2">Reservas</p>
              <div className="flex flex-wrap gap-3">{reserves.map((r) => <Link key={r.player.id} to={`/jogador/${r.player.id}`} className="flex items-center gap-2 text-sm text-white"><Avatar player={r.player} size={28} />{r.player.name}</Link>)}</div>
            </Card>
          )}
          <p className="text-[11px] text-prata/50 text-center">{Object.entries(ROLE_LABEL).filter(([k]) => k !== 'reserva').map(([, v]) => v).join(' · ')}</p>
        </>
      )}
    </div>
  )
}

function HeadToHead({ match, home, away }) {
  const { data } = useData()
  if (!home || !away) return null
  const teamsByName = (name) => new Set(data.teams.filter((t) => t.name === name).map((t) => t.id))
  const hs = teamsByName(home.name), as = teamsByName(away.name)
  const list = data.matches.filter((m) => m.id !== match.id && isDone(m) &&
    ((hs.has(m.home_team_id) && as.has(m.away_team_id)) || (as.has(m.home_team_id) && hs.has(m.away_team_id))))
  const teamById = new Map(data.teams.map((t) => [t.id, t]))
  return (
    <section>
      <h3 className="text-sm uppercase tracking-widest text-prata/60 mb-2">Confrontos anteriores</h3>
      <Card className="divide-y divide-line/70">
        {list.length ? list.map((m) => <MatchRow key={m.id} match={m} teamById={teamById} events={data.events} />) : <Empty>Sem confrontos registrados entre essas equipes.</Empty>}
      </Card>
    </section>
  )
}
