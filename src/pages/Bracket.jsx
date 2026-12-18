import { Link } from 'react-router-dom'
import { Trophy } from 'lucide-react'
import { useEdition } from '../lib/store'
import { bracket, isDone, isLive, scoreOf, winnerOf } from '../lib/compute'
import { fmtDateTime } from '../lib/format'
import { Card, Crest, LiveClock, PageTitle } from '../components/ui'

function Slot({ team, label, provisional, score, pen, win, lose }) {
  return (
    <div className={`flex items-center gap-2 px-3 py-2 ${lose ? 'opacity-50' : ''}`}>
      <Crest team={team} size={22} />
      <span className={`flex-1 truncate text-sm ${team ? 'text-white' : 'text-prata/60 italic'} ${win ? 'font-semibold' : ''}`}>{team ? team.name : label}{provisional && team ? ' *' : ''}</span>
      {score != null && <span className="tabular-nums font-semibold text-white">{score}{pen != null && <sup className="text-[10px] text-prata/70 ml-0.5">({pen})</sup>}</span>}
    </div>
  )
}

function Tie({ b, teamById, events }) {
  const m = b.match
  const mm = { ...m, home_team_id: b.home.teamId, away_team_id: b.away.teamId }
  const started = isDone(m) || isLive(m)
  const [gh, ga] = started ? scoreOf(mm, events) : [null, null]
  const w = winnerOf(mm, events)
  return (
    <Link to={`/partida/${m.id}`} className="block">
      <Card className={`md:w-60 divide-y divide-line/70 ${isLive(m) ? 'border-red-500/50' : ''}`}>
        <div className="px-3 py-1.5 text-[10px] uppercase tracking-widest text-prata/50 flex justify-between"><span>{m.code}</span>{isLive(m) ? <LiveClock match={m} compact /> : <span>{isDone(m) ? 'Encerrado' : fmtDateTime(m.scheduled_at)}</span>}</div>
        <Slot team={teamById.get(b.home.teamId)} label={m.home_label} provisional={b.home.provisional} score={gh} pen={m.pen_home} win={w && w === b.home.teamId} lose={w && w !== b.home.teamId} />
        <Slot team={teamById.get(b.away.teamId)} label={m.away_label} provisional={b.away.provisional} score={ga} pen={m.pen_away} win={w && w === b.away.teamId} lose={w && w !== b.away.teamId} />
      </Card>
    </Link>
  )
}

export default function Bracket() {
  const { matches, table, events, teamById } = useEdition()
  const list = bracket({ matches, table, events })
  const col = (phase) => list.filter((b) => b.match.phase === phase)
  const final = col('final')[0]
  const champ = final && isDone(final.match) ? teamById.get(winnerOf({ ...final.match, home_team_id: final.home.teamId, away_team_id: final.away.teamId }, events)) : null
  const provisional = list.some((b) => b.home.provisional || b.away.provisional)

  return (
    <div>
      <PageTitle sub="Quartas: 2º × 7º, 3º × 6º e 4º × 5º. O 1º colocado espera na semifinal.">Mata-mata</PageTitle>
      {champ && (
        <Card className="p-6 mb-6 text-center relative overflow-hidden" style={{ background: `radial-gradient(circle at 50% 0%, ${champ.color_primary}66, transparent 70%)` }}>
          <Trophy className="mx-auto text-amber-300" size={40} />
          <p className="text-xs uppercase tracking-[0.3em] text-amber-200 mt-2">Campeão</p>
          <div className="flex items-center justify-center gap-3 mt-3"><Crest team={champ} size={56} /><span className="font-display font-black italic uppercase text-3xl metal">{champ.name}</span></div>
        </Card>
      )}
      <div className="md:overflow-x-auto no-scrollbar md:-mx-4 md:px-4">
        <div className="flex flex-col md:flex-row gap-6 md:min-w-max items-stretch pb-4">
          {[['Quartas de final', 'quartas'], ['Semifinais', 'semi'], ['Final', 'final']].map(([label, ph]) => (
            <div key={ph} className="flex flex-col">
              <p className="text-xs uppercase tracking-widest text-prata/60 mb-3 flex items-center gap-1.5"><Trophy size={13} />{label}</p>
              <div className="flex flex-col justify-around gap-3 flex-1">
                {ph === 'semi' && null}
                {col(ph).map((b) => <Tie key={b.match.id} b={b} teamById={teamById} events={events} />)}
              </div>
            </div>
          ))}
          <div className="hidden md:flex flex-col justify-center items-center w-40">
            <Trophy size={56} className={champ ? 'text-amber-300' : 'text-prata/30'} />
            <p className="text-xs text-prata/60 mt-2 text-center">{champ ? champ.name : 'Campeão'}</p>
          </div>
        </div>
      </div>
      {provisional && <p className="text-xs text-prata/50 mt-2">* Vaga provisória pela classificação atual. O chaveamento é confirmado quando a fase de classificação termina.</p>}
    </div>
  )
}
