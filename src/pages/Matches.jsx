import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CalendarDays, Trophy } from 'lucide-react'
import { useEdition } from '../lib/store'
import { bracket, isDone, isLive, KNOCKOUT, matchOrder, PHASE_LABEL } from '../lib/compute'
import { dayKey, dayLabel } from '../lib/format'
import { Card, Crest, Empty, MatchLine, matchMeta, PageTitle, Panel, UnderTabs } from '../components/ui'
import { Select } from '../components/motion'

export default function Matches() {
  const [params] = useSearchParams()
  const [team, setTeam] = useState(params.get('equipe') || '')
  const [phase, setPhase] = useState('')
  const [day, setDay] = useState('')
  const [status, setStatus] = useState('todas')
  const { edition, matches, events, teamById, teams, table } = useEdition()

  const resolved = useMemo(() => {
    const map = new Map(bracket({ matches, table, events }).map((b) => [b.match.id, b]))
    return (m) => map.get(m.id)
  }, [matches, table, events])

  const phaseKey = (m) => (m.phase === 'grupos' ? `r${m.round}` : m.phase)
  const phaseLabel = (m) => (m.phase === 'grupos' ? `${m.round ?? '-'}ª rodada` : PHASE_LABEL[m.phase])
  const all = [...matches].sort(matchOrder)
  const phases = [...new Map(all.map((m) => [phaseKey(m), phaseLabel(m)])).entries()]
  const days = [...new Set(all.map((m) => dayKey(m.scheduled_at)))]

  const list = all.filter((m) => {
    const b = resolved(m)
    const h = m.home_team_id || b?.home.teamId, a = m.away_team_id || b?.away.teamId
    if (team && h !== team && a !== team) return false
    if (phase && phaseKey(m) !== phase) return false
    if (day && dayKey(m.scheduled_at) !== day) return false
    if (status === 'ao_vivo') return isLive(m)
    if (status === 'encerradas') return isDone(m)
    if (status === 'proximas') return m.status === 'agendado'
    return true
  })
  const by = new Map()
  for (const m of list) { const k = phaseLabel(m); if (!by.has(k)) by.set(k, []); by.get(k).push(m) }
  const cross = edition?.format?.cross_group

  return (
    <div className="space-y-4">
      <PageTitle>Partidas</PageTitle>
      <Card>
        <UnderTabs className="px-2" value={status} onChange={setStatus} tabs={[{ value: 'todas', label: 'Todas' }, { value: 'ao_vivo', label: 'Ao vivo' }, { value: 'proximas', label: 'Próximas' }, { value: 'encerradas', label: 'Encerradas' }]} />
        <div className="p-3 space-y-2">
          <Select label="Fase" value={phase} onChange={setPhase} options={[{ value: '', label: 'Todas as fases' }, ...phases.map(([k, l]) => ({ value: k, label: l }))]} />
          <Select label="Equipe" value={team} onChange={setTeam} options={[{ value: '', label: 'Todas as equipes' }, ...teams.map((t) => ({ value: t.id, label: t.name, icon: <Crest team={t} size={22} /> }))]} />
          <Select label="Data" value={day} onChange={setDay} options={[{ value: '', label: 'Todas as datas' }, ...days.map((d) => ({ value: d, label: dayLabel(d) }))]} />
          <p className="text-[13px] text-prata/60 pt-1 px-1">{cross ? 'Quatro jogos por time na fase de classificação, sempre contra o grupo oposto.' : 'Fase de classificação dentro do próprio grupo.'} Horários de Maceió.</p>
        </div>
      </Card>
      {list.length === 0 && <Card className="py-2"><Empty>Sem partidas para esses filtros. <button className="text-violeta block mx-auto mt-1" onClick={() => { setTeam(''); setPhase(''); setDay(''); setStatus('todas') }}>Ver todas</button></Empty></Card>}
      <div key={`${status}|${phase}|${team}|${day}`} className="stagger space-y-4">
      {[...by.entries()].map(([label, ms], i) => (
        <div key={label} style={{ '--i': Math.min(i, 8) }}>
        <Panel icon={KNOCKOUT.includes(ms[0].phase) ? Trophy : CalendarDays} title={label} bodyClass="divide-y divide-line/50">
          {ms.map((m) => {
            const b = resolved(m)
            return <MatchLine key={m.id} match={m} teamById={teamById} events={events} meta={matchMeta(m).replace(/^[^·]+· /, '')}
              homeId={m.home_team_id || b?.home.teamId} awayId={m.away_team_id || b?.away.teamId}
              provisional={{ home: !m.home_team_id && b?.home.provisional, away: !m.away_team_id && b?.away.provisional }} />
          })}
        </Panel>
        </div>
      ))}
      </div>
      {matches.some((m) => !m.scheduled_at) && <p className="text-xs text-prata/50">* vaga provisória, pela classificação atual. <Link to="/mata-mata" className="text-violeta">Ver chaveamento</Link></p>}
    </div>
  )
}
