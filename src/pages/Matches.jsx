import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useEdition } from '../lib/store'
import { bracket, isDone, isLive, matchOrder, PHASE_LABEL } from '../lib/compute'
import { dayKey, dayLabel } from '../lib/format'
import { Card, Empty, MatchRow, PageTitle, Tabs } from '../components/ui'

export default function Matches() {
  const [params, setParams] = useSearchParams()
  const [view, setView] = useState(params.get('ver') || 'data')
  const [team, setTeam] = useState(params.get('equipe') || '')
  const [status, setStatus] = useState('todas')
  const { matches, events, teamById, teams, table } = useEdition()

  const resolved = useMemo(() => {
    const map = new Map(bracket({ matches, table, events }).map((b) => [b.match.id, b]))
    return (m) => map.get(m.id)
  }, [matches, table, events])

  const list = [...matches].sort(matchOrder).filter((m) => {
    const b = resolved(m)
    const h = m.home_team_id || b?.home.teamId, a = m.away_team_id || b?.away.teamId
    if (team && h !== team && a !== team) return false
    if (status === 'ao_vivo') return isLive(m)
    if (status === 'encerradas') return isDone(m)
    if (status === 'proximas') return m.status === 'agendado'
    return true
  })

  let groups = []
  if (view === 'data') {
    const by = new Map()
    for (const m of list) { const k = dayKey(m.scheduled_at); if (!by.has(k)) by.set(k, []); by.get(k).push(m) }
    groups = [...by.entries()].map(([k, ms]) => [dayLabel(k), ms])
  } else if (view === 'rodada') {
    const by = new Map()
    for (const m of list) { const k = m.phase === 'grupos' ? `Rodada ${m.round ?? '-'}` : PHASE_LABEL[m.phase]; if (!by.has(k)) by.set(k, []); by.get(k).push(m) }
    groups = [...by.entries()]
  } else {
    const by = new Map()
    for (const m of list) { const k = PHASE_LABEL[m.phase]; if (!by.has(k)) by.set(k, []); by.get(k).push(m) }
    groups = [...by.entries()]
  }

  return (
    <div>
      <PageTitle>Partidas</PageTitle>
      <div className="space-y-3 mb-5">
        <Tabs value={view} onChange={(v) => { setView(v); setParams((p) => { p.set('ver', v); return p }) }} tabs={[{ value: 'data', label: 'Por data' }, { value: 'rodada', label: 'Por rodada' }, { value: 'fase', label: 'Por fase' }]} />
        <Tabs value={status} onChange={setStatus} tabs={[{ value: 'todas', label: 'Todas' }, { value: 'ao_vivo', label: 'Ao vivo' }, { value: 'proximas', label: 'Próximas' }, { value: 'encerradas', label: 'Encerradas' }]} />
        <select value={team} onChange={(e) => setTeam(e.target.value)} className="max-w-xs">
          <option value="">Todas as equipes</option>
          {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </div>
      {groups.length === 0 && <Empty>Nenhuma partida neste filtro.</Empty>}
      <div className="space-y-6">
        {groups.map(([label, ms]) => (
          <section key={label}>
            <h2 className="text-sm uppercase tracking-widest text-prata/60 mb-2">{label}</h2>
            <Card className="divide-y divide-line/70">
              {ms.map((m) => {
                const b = resolved(m)
                return <MatchRow key={m.id} match={m} teamById={teamById} events={events}
                  homeId={m.home_team_id || b?.home.teamId} awayId={m.away_team_id || b?.away.teamId}
                  provisional={{ home: !m.home_team_id && b?.home.provisional, away: !m.away_team_id && b?.away.provisional }} />
              })}
            </Card>
          </section>
        ))}
      </div>
      {matches.some((m) => !m.scheduled_at) && <p className="text-xs text-prata/50 mt-6">Horários marcados como "a definir" são atualizados pela organização. * vaga provisória, pela classificação atual.</p>}
    </div>
  )
}
