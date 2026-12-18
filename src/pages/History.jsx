import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Trophy } from 'lucide-react'
import { useData, useEdition } from '../lib/store'
import { isDone, matchOrder, playerStats, ranking } from '../lib/compute'
import { Avatar, Card, Crest, Empty, MatchRow, PageTitle, SectionTitle, StandingsTable, Tabs } from '../components/ui'
import { AwardList } from './Awards'

export function History() {
  const { data } = useData()
  const [tab, setTab] = useState('edicoes')
  const eds = [...data.editions].sort((a, b) => b.year - a.year)
  return (
    <div>
      <PageTitle sub="Todas as edições da Supercopa Racha.">Histórico</PageTitle>
      <Tabs className="mb-4" value={tab} onChange={setTab} tabs={[{ value: 'edicoes', label: 'Edições' }, { value: 'ranking', label: 'Ranking histórico' }]} />
      {tab === 'edicoes' ? (
        <div className="grid sm:grid-cols-2 gap-3">
          {eds.map((e) => {
            const champ = data.teams.find((t) => t.id === e.champion_team_id)
            const vice = data.teams.find((t) => t.id === e.runner_up_team_id)
            return (
              <Link key={e.id} to={`/historico/${e.id}`} className="block bg-card border border-line rounded-2xl overflow-hidden hover:border-violeta">
                {e.cover_url && <img src={e.cover_url} alt="" className="w-full aspect-[16/7] object-cover" loading="lazy" />}
                <div className="p-4">
                  <p className="text-xs text-prata/60">{e.year}{e.number ? ` · ${e.number}ª edição` : ''}{e.is_current ? ' · edição atual' : ''}</p>
                  <p className="font-display font-black italic uppercase text-white text-lg">{e.subtitle || e.name}</p>
                  {(champ || e.champion_name) && <p className="text-sm text-amber-200 mt-1 flex items-center gap-1.5"><Trophy size={14} />{champ?.name || e.champion_name}</p>}
                  {(vice || e.runner_up_name) && <p className="text-xs text-prata/60">Vice: {vice?.name || e.runner_up_name}</p>}
                </div>
              </Link>
            )
          })}
        </div>
      ) : <AllTime />}
    </div>
  )
}

function AllTime() {
  const { data } = useData()
  const confirmed = data.editions.filter((e) => e.confirmed)
  const [k, setK] = useState('G')
  const rows = useMemo(() => {
    const acc = new Map()
    for (const e of confirmed) {
      const matches = data.matches.filter((m) => m.edition_id === e.id)
      const ids = new Set(matches.map((m) => m.id))
      const st = playerStats({ editionId: e.id, players: data.players, rosters: data.rosters.filter((r) => r.edition_id === e.id), matches, events: data.events.filter((x) => ids.has(x.match_id)), matchPlayers: data.match_players.filter((x) => ids.has(x.match_id)) })
      for (const s of st) {
        const a = acc.get(s.pid) || { pid: s.pid, player: s.player, G: 0, A: 0, J: 0, T: 0, GA: 0 }
        a.G += s.G; a.A += s.A; a.J += s.J; a.GA += s.GA
        if (e.champion_team_id && s.roster?.team_id === e.champion_team_id) a.T++
        acc.set(s.pid, a)
      }
    }
    return [...acc.values()]
  }, [data, confirmed])
  if (!confirmed.length) return <Empty>O ranking histórico só soma edições com dados confirmados pela organização. Nenhuma foi marcada como confirmada ainda.</Empty>
  const list = ranking(rows.map((r) => ({ ...r, T: r.T })), k)
  return (
    <div>
      <Tabs className="mb-3" value={k} onChange={setK} tabs={[{ value: 'G', label: 'Gols' }, { value: 'A', label: 'Assistências' }, { value: 'GA', label: 'G+A' }, { value: 'T', label: 'Títulos' }]} />
      <Card>
        {list.length === 0 && <Empty>Sem registros.</Empty>}
        {list.slice(0, 50).map((s) => (
          <Link key={s.pid} to={`/jogador/${s.pid}`} className="flex items-center gap-3 px-4 py-2.5 border-b border-line/60 last:border-0">
            <span className="w-6 text-sm text-prata/60">{s.pos}</span><Avatar player={s.player} size={34} /><span className="flex-1 text-white">{s.player.name}</span><span className="font-display font-black text-xl text-white">{s.value}</span>
          </Link>
        ))}
      </Card>
      <p className="text-xs text-prata/50 mt-3">Soma apenas as edições confirmadas: {confirmed.map((e) => e.year).join(', ')}.</p>
    </div>
  )
}

export function HistoryEdition() {
  const { id } = useParams()
  const { data } = useData()
  const ed = useEdition(id)
  const [tab, setTab] = useState('resumo')
  if (!ed.edition) return <Empty>Edição não encontrada.</Empty>
  const e = ed.edition
  const champ = ed.teamById.get(e.champion_team_id), vice = ed.teamById.get(e.runner_up_team_id)
  const media = data.media.filter((m) => m.edition_id === id).sort((a, b) => a.sort - b.sort)
  return (
    <div className="space-y-5">
      <Link to="/historico" className="text-sm text-prata/70">← Histórico</Link>
      <PageTitle sub={`${e.year}${e.venue ? ` · ${e.venue}` : ''}`}>{e.subtitle || e.name}</PageTitle>
      {(champ || e.champion_name) && (
        <Card className="p-5 flex items-center gap-4">
          <Trophy className="text-amber-300" size={36} />
          <div><p className="text-xs uppercase tracking-widest text-amber-200">Campeão</p><p className="text-white font-display font-black italic uppercase text-xl flex items-center gap-2">{champ && <Crest team={champ} size={28} />}{champ?.name || e.champion_name}</p>
            {(vice || e.runner_up_name) && <p className="text-sm text-prata/70">Vice: {vice?.name || e.runner_up_name}</p>}</div>
        </Card>
      )}
      {e.notes && <p className="text-prata/80 whitespace-pre-line">{e.notes}</p>}
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'resumo', label: 'Equipes' }, { value: 'jogos', label: 'Resultados' }, { value: 'stats', label: 'Estatísticas' }, { value: 'premios', label: 'Premiações' }, { value: 'midia', label: 'Fotos e vídeos' }]} />
      {tab === 'resumo' && (ed.teams.length ? (
        <>
          {ed.table.some((r) => r.J) && <Card><StandingsTable table={ed.table} format={e.format} compact /></Card>}
          <div className="grid sm:grid-cols-2 gap-3">
            {ed.teams.map((t) => (
              <Card key={t.id} className="p-4">
                <Link to={`/equipe/${t.id}`} className="flex items-center gap-2 mb-2"><Crest team={t} size={26} /><span className="text-white font-semibold">{t.name}</span></Link>
                <p className="text-sm text-prata/80">{ed.rosters.filter((r) => r.team_id === t.id).map((r) => ed.playerById.get(r.player_id)?.name).filter(Boolean).join(', ') || 'Elenco não registrado'}</p>
              </Card>
            ))}
          </div>
        </>
      ) : <Empty>Os dados completos desta edição ainda não foram cadastrados.</Empty>)}
      {tab === 'jogos' && <Card className="divide-y divide-line/70">{ed.matches.filter(isDone).sort(matchOrder).map((m) => <MatchRow key={m.id} match={m} teamById={ed.teamById} events={ed.events} />)}{!ed.matches.some(isDone) && <Empty>Sem resultados registrados.</Empty>}</Card>}
      {tab === 'stats' && (
        <div className="grid sm:grid-cols-2 gap-3">
          {[['G', 'Artilharia'], ['A', 'Assistências']].map(([k, l]) => (
            <Card key={k} className="p-4"><SectionTitle>{l}</SectionTitle>
              {ranking(ed.stats, k).slice(0, 10).map((s) => <Link key={s.pid} to={`/jogador/${s.pid}`} className="flex items-center gap-2 py-1.5"><span className="w-5 text-sm text-prata/60">{s.pos}</span><Avatar player={s.player} size={28} /><span className="flex-1 text-white text-sm">{s.player.name}</span><b className="text-white">{s.value}</b></Link>)}
              {!ranking(ed.stats, k).length && <Empty>Sem registros.</Empty>}
            </Card>
          ))}
        </div>
      )}
      {tab === 'premios' && <AwardList editionId={id} />}
      {tab === 'midia' && (media.length ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {media.map((m) => m.kind === 'foto'
            ? <a key={m.id} href={m.url} target="_blank" rel="noreferrer"><img src={m.url} alt={m.caption || ''} className="w-full aspect-square object-cover rounded-xl" loading="lazy" /></a>
            : <a key={m.id} href={m.url} target="_blank" rel="noreferrer" className="aspect-square rounded-xl bg-card border border-line grid place-items-center text-sm text-white p-3 text-center">▶ {m.caption || 'Vídeo'}</a>)}
        </div>
      ) : <Empty>Sem fotos ou vídeos cadastrados.</Empty>)}
    </div>
  )
}
