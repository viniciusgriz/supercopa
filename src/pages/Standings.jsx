import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useEdition } from '../lib/store'
import { criteriaLabel, isLive } from '../lib/compute'
import { Card, Crest, GroupsCard, LiveDot, PageTitle, StandingsTable, UnderTabs, ZoneLegend } from '../components/ui'

export default function Standings() {
  const { edition, table, teams, matches } = useEdition()
  const [view, setView] = useState('geral')
  const anyLive = matches.some((m) => m.phase === 'grupos' && isLive(m))
  const groups = [...new Set(teams.map((t) => t.group_label).filter(Boolean))].sort()
  return (
    <div>
      <PageTitle sub="Classificação única: as oito equipes disputam a mesma tabela.">Classificação</PageTitle>
      <UnderTabs className="mb-4" value={view} onChange={setView} tabs={[{ value: 'geral', label: 'Geral' }, { value: 'grupos', label: 'Grupos' }]} />
      {view === 'geral' ? (
        <>
          {anyLive && <p className="flex items-center gap-2 text-sm text-red-300 mb-3"><LiveDot />Tabela ao vivo: já conta o placar dos jogos em andamento.</p>}
          <Card><StandingsTable table={table} format={edition?.format} /><ZoneLegend format={edition?.format} /></Card>
          <Card className="p-4 mt-4 text-sm">
            <p className="text-xs uppercase tracking-widest text-prata/60 mb-2">Critérios de desempate</p>
            <ol className="list-decimal pl-5 space-y-0.5 text-prata/90">{(edition?.tiebreakers || []).map((c) => <li key={c}>{criteriaLabel(c)}</li>)}</ol>
          </Card>
        </>
      ) : (
        <div className="space-y-4">
        <GroupsCard teams={teams} groups={groups} />
        <div className="grid sm:grid-cols-2 gap-4">
          {groups.map((g) => (
            <Card key={g} className="p-4">
              <p className="font-display font-black italic uppercase text-white mb-1">Grupo {g}</p>
              <p className="text-xs text-prata/60 mb-3">{edition?.format?.cross_group ? 'Cada equipe enfrenta as quatro do grupo oposto.' : 'Jogos dentro do próprio grupo.'}</p>
              {teams.filter((t) => t.group_label === g).map((t) => {
                const row = table.find((r) => r.team.id === t.id)
                return (
                  <Link key={t.id} to={`/equipe/${t.id}`} className="flex items-center gap-3 py-2 border-t border-line/60 first:border-0">
                    <Crest team={t} size={26} /><span className="text-white flex-1">{t.name}</span>
                    <span className="text-xs text-prata/60">{row?.pos}º geral · {row?.Pts} pts</span>
                  </Link>
                )
              })}
            </Card>
          ))}
        </div>
        </div>
      )}
    </div>
  )
}
