import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useData, useEdition } from '../lib/store'
import { isDone, isLive, matchOrder, ranking, roleText, teamForm } from '../lib/compute'
import { contrastText } from '../lib/format'
import { Avatar, Card, Crest, Empty, FormBadges, MatchLine, matchMeta, PageTitle, SectionTitle, StatTile, teamLabel, UnderTabs } from '../components/ui'

export function Teams() {
  const { teams, table, matches, rosters } = useEdition()
  const started = matches.some((m) => isLive(m) || isDone(m))
  return (
    <div>
      <PageTitle>Equipes</PageTitle>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {teams.map((t) => {
          const row = table.find((r) => r.team.id === t.id)
          return (
            <Link key={t.id} to={`/equipe/${t.id}`} className="press rounded-2xl p-4 border border-line text-center flex flex-col items-center gap-2 hover:border-white/25"
              style={{ background: `linear-gradient(160deg, ${t.color_primary}55, #0E1534 65%)` }}>
              <Crest team={t} size={64} />
              <span className="text-white font-semibold leading-tight">{t.name}</span>
              <span className="text-xs text-prata/70">{started ? `${row?.pos}º · ${row?.Pts} pts` : `${rosters.filter((r) => r.team_id === t.id).length} atletas`}{t.group_label ? ` · Grupo ${t.group_label}` : ''}</span>
            </Link>
          )
        })}
      </div>
    </div>
  )
}

export function TeamPage() {
  const { id } = useParams()
  const [tab, setTab] = useState('elenco')
  const { data } = useData()
  const team = data.teams.find((t) => t.id === id)
  const ed = useEdition(team?.edition_id)
  if (!team) return <Empty>Equipe não encontrada.</Empty>
  const row = ed.table.find((r) => r.team.id === id)
  const roster = ed.rosters.filter((r) => r.team_id === id).sort((a, b) => (a.is_gk - b.is_gk) || (a.number ?? 99) - (b.number ?? 99) || a.sort - b.sort)
  const captain = roster.find((r) => r.is_captain)
  const ms = ed.matches.filter((m) => m.home_team_id === id || m.away_team_id === id).sort(matchOrder)
  const upcoming = ms.filter((m) => !isDone(m))
  const past = ms.filter(isDone).reverse()
  const teamStats = ed.stats.filter((s) => s.roster?.team_id === id)
  const scorers = ranking(teamStats, 'G').slice(0, 5)
  const assists = ranking(teamStats, 'A').slice(0, 5)
  const fg = contrastText(team.color_primary)

  return (
    <div className="space-y-4">
      <section className="rounded-3xl overflow-hidden border border-line relative" style={{ background: `linear-gradient(135deg, ${team.color_primary}cc, ${team.color_primary}33 55%, #0A1030)` }}>
        {team.photo_url && <img src={team.photo_url} alt={`Elenco do ${team.name}`} className="w-full max-h-72 object-cover" />}
        <div className="p-5 flex items-center gap-4">
          <Crest team={team} size={72} />
          <div className="min-w-0">
            {team.group_label && <p className="text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: fg, opacity: 0.75 }}>Grupo {team.group_label}</p>}
            <h1 className="font-display font-black italic uppercase text-[1.9rem] leading-none break-words" style={{ color: fg }}>{team.name}</h1>
            {captain && <p className="text-sm mt-1.5" style={{ color: fg, opacity: 0.85 }}>Capitão · {ed.playerById.get(captain.player_id)?.name}</p>}
            {row && row.J > 0 && <div className="mt-2"><FormBadges form={teamForm(id, ed.matches, ed.events)} /></div>}
          </div>
        </div>
      </section>

      <UnderTabs value={tab} onChange={setTab} tabs={[{ value: 'elenco', label: 'Elenco' }, { value: 'partidas', label: 'Partidas' }, { value: 'desempenho', label: 'Desempenho' }, ...(team.kit_url ? [{ value: 'uniforme', label: 'Uniforme' }] : [])]} />

      {tab === 'elenco' && (
        <Card className="divide-y divide-line/60 overflow-hidden">
          {roster.length === 0 && <Empty>Elenco ainda não cadastrado.</Empty>}
          {roster.map((r) => {
            const p = ed.playerById.get(r.player_id)
            if (!p) return null
            return (
              <Link key={r.id} to={`/jogador/${p.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-white/[0.03]">
                <Avatar player={p} size={42} />
                <div className="flex-1 min-w-0">
                  <p className="text-white font-semibold truncate flex items-center gap-1.5">{p.name}{r.is_captain && <span className="text-[10px] font-black bg-amber-300 text-midnight rounded px-1 leading-4">C</span>}</p>
                  <p className="text-xs text-prata/60 flex items-center gap-1.5"><Crest team={team} size={13} />{teamLabel(team)} · {roleText(r)}</p>
                </div>
                {r.number != null && <span className="font-display font-black text-xl text-prata/40">{r.number}</span>}
              </Link>
            )
          })}
          {!roster.some((r) => r.is_gk) && <div className="px-4 py-3 text-sm text-prata/50 italic">Goleiro a definir</div>}
        </Card>
      )}

      {tab === 'partidas' && (
        <Card className="divide-y divide-line/50 overflow-hidden">
          {ms.length === 0 && <Empty>Nenhuma partida cadastrada.</Empty>}
          {ms.map((m) => <MatchLine key={m.id} match={m} teamById={ed.teamById} events={ed.events} meta={matchMeta(m)} />)}
        </Card>
      )}

      {tab === 'desempenho' && (
        <div className="space-y-4">
          {row && (
            <div className="grid grid-cols-4 gap-2">
              <StatTile label="Posição" value={`${row.pos}º`} /><StatTile label="Pontos" value={row.Pts} /><StatTile label="Jogos" value={row.J} /><StatTile label="Vitórias" value={row.V} />
              <StatTile label="Empates" value={row.E} /><StatTile label="Derrotas" value={row.D} /><StatTile label="Gols" value={row.GP} /><StatTile label="Saldo" value={row.SG} />
            </div>
          )}
          <div className="grid md:grid-cols-2 gap-4">
            <div><SectionTitle>Artilheiros</SectionTitle><Card className="p-2">{scorers.length ? scorers.map((s) => <LeaderRow key={s.pid} s={s} />) : <Empty>Sem gols ainda.</Empty>}</Card></div>
            <div><SectionTitle>Assistências</SectionTitle><Card className="p-2">{assists.length ? assists.map((s) => <LeaderRow key={s.pid} s={s} />) : <Empty>Sem assistências ainda.</Empty>}</Card></div>
          </div>
        </div>
      )}

      {tab === 'uniforme' && team.kit_url && <Card className="p-3"><img src={team.kit_url} alt="Uniforme" className="mx-auto max-h-96 object-contain" /></Card>}
    </div>
  )
}

function LeaderRow({ s }) {
  return (
    <Link to={`/jogador/${s.pid}`} className="flex items-center gap-3 px-2 py-1.5">
      <span className="w-4 text-sm text-prata/60">{s.pos}</span><Avatar player={s.player} size={30} />
      <span className="flex-1 text-white text-sm">{s.player.name}</span><span className="font-bold text-white">{s.value}</span>
    </Link>
  )
}
