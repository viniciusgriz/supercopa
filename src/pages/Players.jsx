import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Crown, Search, Trophy } from 'lucide-react'
import { useData, useEdition } from '../lib/store'
import { isDone, isLive, matchOrder, playerStats, ROLE_LABEL, scoreOf } from '../lib/compute'
import { Avatar, Card, Crest, Empty, PageTitle, SectionTitle, StatTile, teamLabel } from '../components/ui'

const norm = (s = '') => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export function Players() {
  const { data } = useData()
  const ed = useEdition()
  const [q, setQ] = useState('')
  const [team, setTeam] = useState('')
  const [all, setAll] = useState(false)
  const list = useMemo(() => {
    const base = all ? data.players.map((p) => ({ p, r: ed.rosters.find((r) => r.player_id === p.id) }))
      : ed.rosters.map((r) => ({ p: ed.playerById.get(r.player_id), r })).filter((x) => x.p)
    return base.filter(({ p, r }) => (!q || norm(p.name + ' ' + (p.full_name || '')).includes(norm(q))) && (!team || r?.team_id === team))
      .sort((a, b) => a.p.name.localeCompare(b.p.name))
  }, [data.players, ed, q, team, all])

  return (
    <div>
      <PageTitle sub="Pesquise seu nome e veja seus números.">Jogadores</PageTitle>
      <div className="space-y-2 mb-4">
        <div className="relative">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-prata/50" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar jogador" className="pl-10" />
        </div>
        <div className="flex gap-2">
          <select value={team} onChange={(e) => setTeam(e.target.value)}><option value="">Todas as equipes</option>{ed.teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
          <select value={all ? 'todos' : 'edicao'} onChange={(e) => setAll(e.target.value === 'todos')}><option value="edicao">Edição atual</option><option value="todos">Todas as edições</option></select>
        </div>
      </div>
      <div className="panel overflow-hidden grid sm:grid-cols-2 sm:gap-px sm:bg-line/40">
        {list.map(({ p, r }) => {
          const t = ed.teamById.get(r?.team_id)
          return (
            <Link key={p.id} to={`/jogador/${p.id}`} className="flex items-center gap-3 bg-card px-4 py-3 border-b border-line/50 sm:border-0 hover:bg-white/[0.03]">
              <Avatar player={p} size={44} />
              <div className="flex-1 min-w-0">
                <p className="text-white font-semibold truncate flex items-center gap-1.5">{p.name}{r?.is_captain && <span className="text-[10px] font-black bg-amber-300 text-midnight rounded px-1 leading-4">C</span>}</p>
                <p className="text-xs text-prata/60 flex items-center gap-1.5 mt-0.5">{t ? <><Crest team={t} size={14} />{teamLabel(t)} · {r?.is_gk ? 'Goleiro' : 'Linha'}</> : 'Fora da edição atual'}</p>
              </div>
              {r?.number != null && <span className="font-display font-black text-xl text-prata/40">{r.number}</span>}
            </Link>
          )
        })}
      </div>
      {list.length === 0 && <Empty>Nenhum jogador encontrado.</Empty>}
      <div className="mt-6"><Link to="/comparar" className="btn-ghost">Comparar dois jogadores</Link></div>
    </div>
  )
}

export function PlayerPage() {
  const { id } = useParams()
  const { data, current } = useData()
  const p = data.players.find((x) => x.id === id)
  const myRosters = data.rosters.filter((r) => r.player_id === id)
  const editions = data.editions.filter((e) => myRosters.some((r) => r.edition_id === e.id)).sort((a, b) => b.year - a.year)
  const [edId, setEdId] = useState(null)
  const selected = edId || (editions.find((e) => e.id === current?.id) || editions[0])?.id
  const ed = useEdition(selected)
  const s = ed.stats.find((x) => x.pid === id)
  const roster = ed.rosters.find((r) => r.player_id === id)
  const team = ed.teamById.get(roster?.team_id)

  const perEdition = useMemo(() => editions.map((e) => {
    const teams = data.teams.filter((t) => t.edition_id === e.id)
    const matches = data.matches.filter((m) => m.edition_id === e.id)
    const ids = new Set(matches.map((m) => m.id))
    const st = playerStats({ editionId: e.id, players: data.players, rosters: data.rosters.filter((r) => r.edition_id === e.id), matches, events: data.events.filter((ev) => ids.has(ev.match_id)), matchPlayers: data.match_players.filter((mp) => ids.has(mp.match_id)) }).find((x) => x.pid === id)
    const r = myRosters.find((x) => x.edition_id === e.id)
    const t = teams.find((x) => x.id === r?.team_id)
    return { e, t, st, champion: e.champion_team_id && e.champion_team_id === r?.team_id }
  }), [editions, data, id])

  if (!p) return <Empty>Jogador não encontrado.</Empty>
  const titles = perEdition.filter((x) => x.champion)
  const awards = data.awards.filter((a) => a.winner_player_id === id)
  const played = ed.matches.filter((m) => (isDone(m) || isLive(m)) && ed.matchPlayers.some((mp) => mp.match_id === m.id && mp.player_id === id)).sort(matchOrder)

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-line overflow-hidden" style={{ background: `linear-gradient(150deg, ${team?.color_primary || '#10265D'}88, #0A1030 60%)` }}>
        <div className="p-5 flex items-center gap-4">
          <Avatar player={p} size={96} ring={team?.color_secondary || '#7867E8'} />
          <div className="min-w-0">
            <h1 className="font-display font-black italic uppercase text-3xl text-white leading-none break-words">{p.name}</h1>
            <p className="text-sm text-prata/80 mt-1">{ed.edition?.subtitle || ed.edition?.name}{roster?.is_captain && <span className="ml-2 inline-flex items-center gap-1 text-amber-300"><Crown size={13} />Capitão</span>}</p>
            {team && <Link to={`/equipe/${team.id}`} className="mt-2 inline-flex items-center gap-2 text-white"><Crest team={team} size={22} />{team.name}</Link>}
            <div className="flex flex-wrap gap-x-3 text-xs text-prata/70 mt-2">
              {roster?.number != null && <span>Camisa {roster.number}</span>}
              {(roster?.is_gk || roster?.position || p.position) && <span>{roster?.is_gk ? 'Goleiro' : (ROLE_LABEL[roster?.position] || roster?.position || ROLE_LABEL[p.position] || p.position)}</span>}
              {p.foot && <span>Pé {p.foot}</span>}
            </div>
          </div>
        </div>
      </section>

      {editions.length > 1 && (
        <select value={selected} onChange={(e) => setEdId(e.target.value)} className="max-w-xs">
          {editions.map((e) => <option key={e.id} value={e.id}>{e.subtitle || `${e.name} ${e.year}`}</option>)}
        </select>
      )}

      <section>
        <SectionTitle>Resumo</SectionTitle>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          <StatTile label="Partidas" value={s?.J ?? 0} /><StatTile label="Gols" value={s?.G ?? 0} /><StatTile label="Assist." value={s?.A ?? 0} />
          <StatTile label="Gols + assist." value={s?.GA ?? 0} /><StatTile label="Gols/jogo" value={(s?.media ?? 0).toFixed(2).replace('.', ',')} /><StatTile label="Craque do jogo" value={s?.motm ?? 0} />
          <StatTile label="Amarelos" value={s?.ama ?? 0} /><StatTile label="Vermelhos" value={s?.ver ?? 0} /><StatTile label="Títulos" value={titles.length} />
          {roster?.is_gk && <StatTile label="Sem sofrer gol" value={s?.cs ?? 0} />}
        </div>
      </section>

      <section>
        <SectionTitle>Partidas disputadas</SectionTitle>
        <Card className="divide-y divide-line/70">
          {played.length === 0 && <Empty>Ainda sem partidas registradas nesta edição.</Empty>}
          {played.map((m) => {
            const h = ed.teamById.get(m.home_team_id), a = ed.teamById.get(m.away_team_id)
            const [gh, ga] = scoreOf(m, ed.events)
            const g = ed.events.filter((e) => e.match_id === m.id && e.type === 'gol' && e.player_id === id).length
            const as = ed.events.filter((e) => e.match_id === m.id && e.assist_player_id === id).length
            return (
              <Link key={m.id} to={`/partida/${m.id}`} className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-white/5">
                <Crest team={h} size={18} /><span className="text-white truncate">{h?.short_name}</span>
                <span className="font-semibold text-white tabular-nums">{gh} × {ga}</span>
                <span className="text-white truncate">{a?.short_name}</span><Crest team={a} size={18} />
                <span className="ml-auto text-xs text-prata/70">{g ? `⚽ ${g} ` : ''}{as ? `🅰️ ${as} ` : ''}{m.motm_player_id === id ? '⭐' : ''}</span>
              </Link>
            )
          })}
        </Card>
      </section>

      <section>
        <SectionTitle>Histórico e conquistas</SectionTitle>
        <Card className="overflow-x-auto no-scrollbar">
          <table className="w-full text-sm tabular-nums">
            <thead><tr className="text-xs text-prata/60"><th className="text-left font-normal px-4 py-2">Edição</th><th className="text-left font-normal">Equipe</th><th className="font-normal px-2">J</th><th className="font-normal px-2">G</th><th className="font-normal px-2">A</th><th className="font-normal px-2">⭐</th></tr></thead>
            <tbody>
              {perEdition.map(({ e, t, st, champion }) => (
                <tr key={e.id} className="border-t border-line/70">
                  <td className="px-4 py-2 text-white">{e.year}{champion && <Trophy size={13} className="inline ml-1 text-amber-300" />}</td>
                  <td><span className="flex items-center gap-1.5"><Crest team={t} size={16} />{t?.name || '-'}</span></td>
                  <td className="text-center">{st?.J ?? 0}</td><td className="text-center">{st?.G ?? 0}</td><td className="text-center">{st?.A ?? 0}</td><td className="text-center">{st?.motm ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        {(titles.length > 0 || awards.length > 0) && (
          <div className="flex flex-wrap gap-2 mt-3">
            {titles.map(({ e }) => <span key={e.id} className="px-3 py-1.5 rounded-full bg-amber-400/15 text-amber-200 text-sm">🏆 Campeão {e.year}</span>)}
            {awards.map((a) => <span key={a.id} className="px-3 py-1.5 rounded-full bg-violeta/20 text-white text-sm">🏅 {a.name} {data.editions.find((e) => e.id === a.edition_id)?.year}</span>)}
          </div>
        )}
      </section>
      <Link to={`/comparar?a=${id}`} className="btn-ghost">Comparar com outro jogador</Link>
    </div>
  )
}
