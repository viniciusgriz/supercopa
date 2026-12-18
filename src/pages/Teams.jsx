import { Link, useParams } from 'react-router-dom'
import { Crown } from 'lucide-react'
import { useData, useEdition } from '../lib/store'
import { isDone, isLive, matchOrder, ranking, teamForm } from '../lib/compute'
import { contrastText } from '../lib/format'
import { Avatar, Card, Crest, Empty, FormBadges, MatchRow, PageTitle, SectionTitle, StatTile } from '../components/ui'

export function Teams() {
  const { teams, table } = useEdition()
  return (
    <div>
      <PageTitle>Equipes</PageTitle>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {teams.map((t) => {
          const row = table.find((r) => r.team.id === t.id)
          return (
            <Link key={t.id} to={`/equipe/${t.id}`} className="rounded-2xl p-4 border border-line text-center flex flex-col items-center gap-2"
              style={{ background: `linear-gradient(160deg, ${t.color_primary}55, #0E1534 65%)` }}>
              <Crest team={t} size={64} />
              <span className="text-white font-semibold leading-tight">{t.name}</span>
              <span className="text-xs text-prata/70">{row?.pos}º · {row?.Pts} pts{t.group_label ? ` · Grupo ${t.group_label}` : ''}</span>
            </Link>
          )
        })}
      </div>
    </div>
  )
}

export function TeamPage() {
  const { id } = useParams()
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
    <div className="space-y-6">
      <section className="rounded-3xl overflow-hidden border border-line" style={{ background: `linear-gradient(135deg, ${team.color_primary}, ${team.color_secondary}55 60%, #05091C)` }}>
        {team.photo_url && <img src={team.photo_url} alt={`Elenco do ${team.name}`} className="w-full max-h-72 object-cover" />}
        <div className="p-5 flex items-center gap-4">
          <Crest team={team} size={76} />
          <div>
            <h1 className="font-display font-black italic uppercase text-3xl leading-none" style={{ color: fg }}>{team.name}</h1>
            <p className="text-sm mt-1" style={{ color: fg, opacity: 0.8 }}>{ed.edition?.subtitle}{team.group_label ? ` · Grupo ${team.group_label}` : ''}</p>
            {row && <div className="mt-2"><FormBadges form={teamForm(id, ed.matches, ed.events)} /></div>}
          </div>
        </div>
      </section>

      {row && (
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
          <StatTile label="Posição" value={`${row.pos}º`} /><StatTile label="Pontos" value={row.Pts} /><StatTile label="Jogos" value={row.J} /><StatTile label="Vitórias" value={row.V} />
          <StatTile label="Empates" value={row.E} /><StatTile label="Derrotas" value={row.D} /><StatTile label="Gols" value={row.GP} /><StatTile label="Saldo" value={row.SG} />
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        <section>
          <SectionTitle>Elenco</SectionTitle>
          <Card className="divide-y divide-line/70">
            {roster.length === 0 && <Empty>Elenco ainda não cadastrado.</Empty>}
            {roster.map((r) => {
              const p = ed.playerById.get(r.player_id)
              if (!p) return null
              return (
                <Link key={r.id} to={`/jogador/${p.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-white/5">
                  <span className="w-6 text-center text-sm text-prata/60 tabular-nums">{r.number ?? ''}</span>
                  <Avatar player={p} size={36} />
                  <span className="flex-1 text-white">{p.name}</span>
                  {r.is_captain && <span className="text-[10px] font-bold bg-amber-400 text-midnight rounded px-1.5 py-0.5">C</span>}
                  <span className="text-xs text-prata/60">{r.is_gk ? 'Goleiro' : r.position || ''}</span>
                </Link>
              )
            })}
            {!roster.some((r) => r.is_gk) && <div className="px-4 py-2.5 text-sm text-prata/50 italic">Goleiro a definir</div>}
          </Card>
          {captain && <p className="text-xs text-prata/60 mt-2 flex items-center gap-1"><Crown size={12} className="text-amber-300" />Capitão: {ed.playerById.get(captain.player_id)?.name}</p>}
        </section>
        <section className="space-y-6">
          {team.kit_url && <div><SectionTitle>Uniforme</SectionTitle><Card className="p-3"><img src={team.kit_url} alt="Uniforme" className="mx-auto max-h-64 object-contain" /></Card></div>}
          <div>
            <SectionTitle>Artilheiros</SectionTitle>
            <Card className="p-2">{scorers.length ? scorers.map((s) => <LeaderRow key={s.pid} s={s} />) : <Empty>Sem gols ainda.</Empty>}</Card>
          </div>
          <div>
            <SectionTitle>Assistências</SectionTitle>
            <Card className="p-2">{assists.length ? assists.map((s) => <LeaderRow key={s.pid} s={s} />) : <Empty>Sem assistências ainda.</Empty>}</Card>
          </div>
        </section>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <section><SectionTitle>Próximos jogos</SectionTitle><Card className="divide-y divide-line/70">{upcoming.length ? upcoming.map((m) => <MatchRow key={m.id} match={m} teamById={ed.teamById} events={ed.events} />) : <Empty>Nenhum jogo pendente.</Empty>}</Card></section>
        <section><SectionTitle>Resultados</SectionTitle><Card className="divide-y divide-line/70">{past.length ? past.map((m) => <MatchRow key={m.id} match={m} teamById={ed.teamById} events={ed.events} />) : <Empty>Nenhum jogo disputado.</Empty>}</Card></section>
      </div>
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
