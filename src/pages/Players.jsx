import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Crown, Search, Trophy } from 'lucide-react'
import { useData, useEdition } from '../lib/store'
import { isDone, isLive, matchOrder, playerStats, ROLE_LABEL, roleText, scoreOf } from '../lib/compute'
import { Avatar, Card, Crest, Empty, PageTitle, SectionTitle, StatTile, teamLabel, UnderTabs } from '../components/ui'
import { Trajetoria, useAcervo } from './History'
import { Fileira, useVideos } from './TV'
import { edTitle, norm as normKey } from '../lib/acervo'
import { Select } from '../components/motion'
import { NotaBadge } from '../components/LiveLineup'
import { notaConfig } from '../lib/live'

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
          <div className="flex-1 min-w-0"><Select label="Equipe" value={team} onChange={setTeam} options={[{ value: '', label: 'Todas as equipes' }, ...ed.teams.map((t) => ({ value: t.id, label: t.name, icon: <Crest team={t} size={22} /> }))]} /></div>
          <div className="flex-1 min-w-0"><Select label="Edição" value={all ? 'todos' : 'edicao'} onChange={(v) => setAll(v === 'todos')} options={[{ value: 'edicao', label: 'Edição atual' }, { value: 'todos', label: 'Todas as edições' }]} /></div>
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
                <p className="text-xs text-prata/60 flex items-center gap-1.5 mt-0.5">{t ? <><Crest team={t} size={14} />{teamLabel(t)} · {roleText(r)}</> : 'Fora da edição atual'}</p>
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
  const { data, current, settings } = useData()
  const showNota = notaConfig(settings).publica !== false
  const p = data.players.find((x) => x.id === id)
  const myRosters = data.rosters.filter((r) => r.player_id === id)
  const editions = data.editions.filter((e) => myRosters.some((r) => r.edition_id === e.id)).sort((a, b) => b.year - a.year)
  const [edId, setEdId] = useState(null)
  const [tab, setTab] = useState('resumo')
  const acervo = useAcervo()
  const tv = useVideos()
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
  const rec = acervo.byKey.get(normKey(acervo.canon(p.name)))
  const titles = perEdition.filter((x) => x.champion)
  const awards = data.awards.filter((a) => a.winner_player_id === id)
  const played = ed.matches.filter((m) => (isDone(m) || isLive(m)) && ed.lives?.get(m.id)?.played.has(id)).sort(matchOrder)

  return (
    <div className="space-y-5">
      <section className="rounded-3xl border border-line overflow-hidden" style={{ background: `linear-gradient(150deg, ${team?.color_primary || '#10265D'}66, #0A1030 62%)` }}>
        <div className="p-5 flex items-center gap-4">
          <Avatar player={p} size={88} ring={team?.color_secondary || '#7867E8'} />
          <div className="min-w-0">
            {team && <Link to={`/equipe/${team.id}`} className="inline-flex items-center gap-1.5 text-sm text-prata/90"><Crest team={team} size={18} />{team.name}</Link>}
            <h1 className="font-display font-black italic uppercase text-[2rem] text-white leading-none break-words flex items-center gap-2 flex-wrap mt-1">{p.name}{roster?.is_captain && <span className="text-xs not-italic font-black bg-amber-300 text-midnight rounded px-1.5 py-0.5">C</span>}</h1>
            <p className="text-sm text-prata/70 mt-1">{[roster?.is_gk ? 'Goleiro' : (ROLE_LABEL[roster?.position] || roster?.position || 'Linha'), roster?.number != null && `Camisa ${roster.number}`, p.foot && `Pé ${p.foot}`].filter(Boolean).join(' · ')}</p>
          </div>
        </div>
      </section>

      <UnderTabs value={tab} onChange={setTab} tabs={[{ value: 'resumo', label: 'Resumo' }, { value: 'partidas', label: 'Partidas' }, { value: 'historico', label: 'Histórico' }]} />

      {tab === 'resumo' && (
        <section className="space-y-3">
          {editions.length > 1 && (
            <div className="max-w-xs"><Select label="Edição" value={selected} onChange={setEdId} options={editions.map((e) => ({ value: e.id, label: e.subtitle || `${e.name} ${e.year}` }))} /></div>
          )}
          {rec && (rec.G || rec.A || rec.T || rec.awards.length) ? (
            <div>
              <p className="text-[11px] uppercase tracking-widest text-prata/60 mb-2">Na história da Supercopa</p>
              <div className="grid grid-cols-3 gap-2">
                <StatTile label="Gols" value={rec.G} /><StatTile label="Assistências" value={rec.A} /><StatTile label="Títulos" value={titles.length + (rec.T || 0)} />
              </div>
              {rec.awards.length > 0 && <div className="flex flex-wrap gap-2 mt-2">{rec.awards.map((w, i) => <span key={i} className="px-3 py-1.5 rounded-full bg-violeta/20 text-white text-xs">{w.label}, {edTitle(w.e)}</span>)}</div>}
            </div>
          ) : null}
          <p className="text-[11px] uppercase tracking-widest text-prata/60 pt-1">Nesta edição</p>
          {!(s?.J || s?.G || s?.A) ? <Card><Empty>Os números desta edição começam a contar no primeiro jogo.</Empty></Card> : <div className="grid grid-cols-3 gap-2">
            <StatTile label="Jogos" value={s?.J ?? 0} /><StatTile label="Gols" value={s?.G ?? 0} /><StatTile label="Assistências" value={s?.A ?? 0} />
            <StatTile label="Gols + assist." value={s?.GA ?? 0} /><StatTile label="Gols por jogo" value={(s?.media ?? 0).toFixed(2).replace('.', ',')} /><StatTile label="Craque da partida" value={s?.motm ?? 0} />
            <StatTile label="Amarelos" value={s?.ama ?? 0} /><StatTile label="Vermelhos" value={s?.ver ?? 0} />
            {showNota && s?.notas > 0 && <StatTile label={`Nota média · ${s.notas} ${s.notas === 1 ? 'jogo' : 'jogos'}`} value={s.nota.toFixed(2)} />}
            {roster?.is_gk && <StatTile label="Sem sofrer gol" value={s?.cs ?? 0} />}
          </div>}
          {awards.length > 0 && <div className="flex flex-wrap gap-2">{awards.map((a) => <span key={a.id} className="px-3 py-1.5 rounded-full bg-violeta/20 text-white text-sm">🏅 {a.name} {data.editions.find((e) => e.id === a.edition_id)?.year}</span>)}</div>}
          <Fileira list={tv.list.filter((v) => v.player?.id === id)} ed={tv.ed} title="Em vídeo" to="/tv" />
          <Link to={`/comparar?a=${id}`} className="text-sm text-violeta block">Comparar com outro atleta</Link>
          <button onClick={() => setTab('historico')} className="text-sm text-violeta block">Ver histórico na Supercopa</button>
        </section>
      )}

      {tab === 'partidas' && (
        <Card className="divide-y divide-line/70">
          {played.length === 0 && <Empty>Nenhuma participação registrada nesta edição.</Empty>}
          {played.map((m) => {
            const h = ed.teamById.get(m.home_team_id), a = ed.teamById.get(m.away_team_id)
            const [gh, ga] = scoreOf(m, ed.events)
            const g = ed.events.filter((e) => e.match_id === m.id && e.type === 'gol' && e.player_id === id).length
            const as = ed.events.filter((e) => e.match_id === m.id && e.type === 'gol' && e.assist_player_id === id).length
            const nt = showNota ? ed.lives?.get(m.id)?.ratings.get(id)?.value : null
            return (
              <Link key={m.id} to={`/partida/${m.id}`} className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-white/5">
                <Crest team={h} size={18} /><span className="text-white truncate">{h?.short_name}</span>
                <span className="font-semibold text-white tabular-nums">{gh} × {ga}</span>
                <span className="text-white truncate">{a?.short_name}</span><Crest team={a} size={18} />
                <span className="ml-auto text-xs text-prata/70">{[g && `${g} G`, as && `${as} A`, m.motm_player_id === id && 'craque'].filter(Boolean).join(' · ')}</span>
                {nt != null && <NotaBadge value={nt} />}
              </Link>
            )
          })}
        </Card>
      )}

      {tab === 'historico' && (
        <section>
          <h2 className="text-white font-semibold mb-3 flex items-center gap-2"><Trophy size={17} className="text-violeta" />Trajetória na Supercopa</h2>
          <Trajetoria rec={rec} />
          <Link to="/historico?aba=jogadores" className="text-sm text-violeta mt-3 block">Todos os jogadores do acervo</Link>
        </section>
      )}
    </div>
  )
}
