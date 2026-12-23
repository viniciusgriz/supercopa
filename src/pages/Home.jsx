import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BarChart3, CalendarDays, Clock3, Crown, MapPin, Newspaper, Radio, Star, Trophy } from 'lucide-react'
import { useData, useEdition } from '../lib/store'
import { bracket, isDone, isLive, KNOCKOUT, matchOrder, ranking } from '../lib/compute'
import { fmtDate, fmtTime } from '../lib/format'
import { Grow } from '../components/motion'
import { Avatar, Countdown, Crest, Empty, GroupsCard, MatchLine, matchMeta, Panel, StandingsTable, teamLabel, UnderTabs, ZoneLegend } from '../components/ui'
import Pitch from '../components/Pitch'
import { LiveStream, SponsorWall } from './parts'
import { HallStrip } from './History'
import { TVStrip } from './TV'

export default function Home() {
  const { data, settings } = useData()
  const ed = useEdition()
  const { edition, matches, events, teamById, table, stats, teams } = ed
  const sorted = [...matches].sort(matchOrder)
  const rounds = [...new Set(sorted.filter((m) => m.phase === 'grupos').map((m) => m.round))].filter((r) => r != null).sort((a, b) => a - b)
  const firstOpen = rounds.find((r) => sorted.some((m) => m.phase === 'grupos' && m.round === r && !isDone(m)))
  const [tab, setTab] = useState(null)
  if (!edition) return <Empty>Nenhuma edição cadastrada ainda.</Empty>

  const live = sorted.filter(isLive)
  const done = sorted.filter(isDone)
  const progress = matches.length ? Math.round((done.length / matches.length) * 100) : 0
  const started = (edition.starts_at && Date.parse(edition.starts_at) <= Date.now()) || matches.some((m) => isLive(m) || isDone(m))
  const slots = new Map(bracket({ matches, table, events }).map((b) => [b.match.id, b]))
  const line = (m) => {
    const b = slots.get(m.id)
    return <MatchLine key={m.id} match={m} teamById={teamById} events={events} meta={matchMeta(m)}
      homeId={m.home_team_id || b?.home.teamId} awayId={m.away_team_id || b?.away.teamId}
      provisional={{ home: !m.home_team_id && b?.home.provisional, away: !m.away_team_id && b?.away.provisional }} />
  }
  const current = tab ?? (firstOpen != null ? `r${firstOpen}` : rounds.length ? 'mm' : 'r1')
  const tabMatches = current === 'mm' ? sorted.filter((m) => KNOCKOUT.includes(m.phase)) : sorted.filter((m) => m.phase === 'grupos' && `r${m.round}` === current)
  const groups = [...new Set(teams.map((t) => t.group_label).filter(Boolean))].sort()

  const leaders = [['G', 'Gols'], ['A', 'Assistências'], ['GA', 'Gols + assist.']].map(([k, l]) => ({ k, l, list: ranking(stats, k).slice(0, 3) }))
  const selection = data.selections.filter((s) => s.edition_id === edition.id && s.published).sort((a, b) => (b.round || 0) - (a.round || 0) || b.created_at.localeCompare(a.created_at))[0]
  const news = data.news.filter((n) => n.published).sort((a, b) => (b.pinned - a.pinned) || b.published_at.localeCompare(a.published_at)).slice(0, 3)
  const social = settings.social || {}
  const dateLine = edition.starts_at ? `${fmtDate(edition.starts_at, { day: 'numeric' })} e ${fmtDate(edition.ends_at || edition.starts_at, { day: 'numeric', month: 'long' })}` : 'Data a definir'

  return (
    <div className="space-y-4">
      {/* capa */}
      <section className="relative overflow-hidden rounded-3xl border border-white/10 min-h-[300px] sm:min-h-[340px] bg-[#0b0a3a]">
        <img src="./arte/trofeu.jpg" alt="" className="drift absolute right-[-42%] sm:right-[-4%] top-0 h-full w-auto max-w-none object-cover [mask-image:linear-gradient(to_left,black_55%,transparent_95%)]" />
        <div className="sweep" aria-hidden />
        <div className="absolute inset-0 bg-gradient-to-r from-[#070b2b] via-[#070b2b]/70 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#070b2b] to-transparent" />
        <div className="relative p-5 sm:p-8 flex flex-col gap-3 h-full">
          <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.22em] text-violeta"><span className="w-5 h-0.5 bg-violeta" />{edition.subtitle || edition.name}</p>
          <h1 className="font-display font-black italic uppercase text-white text-[2.6rem] sm:text-6xl leading-[0.9] tracking-tight drop-shadow-xl">Supercopa<br />Racha</h1>
          <div className="space-y-1 text-sm text-prata/90">
            <p className="flex items-center gap-2"><CalendarDays size={15} className="text-prata/70" />{dateLine}</p>
            {edition.venue && <p className="flex items-center gap-2"><MapPin size={15} className="text-prata/70" />{edition.venue}</p>}
          </div>
          <div className="mt-2">
            {!started && edition.starts_at ? <Countdown target={edition.starts_at} /> : (
              <div className="max-w-xs">
                <div className="flex justify-between text-xs text-prata/70 mb-1"><span>{live.length ? 'Rolando agora' : 'Progresso'}</span><span>{done.length}/{matches.length} jogos</span></div>
                <div className="h-2 rounded-full bg-black/40 overflow-hidden"><Grow pct={progress} className="bg-gradient-to-r from-eletrico to-violeta shadow-[0_0_14px_rgba(120,103,232,.8)]" /></div>
              </div>
            )}
          </div>
        </div>
      </section>

      <LiveStream />

      {live.length > 0 && (
        <Panel icon={Radio} title="Ao vivo agora" className="live-card" bodyClass="divide-y divide-line/60">
          {live.map(line)}
        </Panel>
      )}

      <div className="grid md:grid-cols-2 gap-4 items-start">
        <Panel icon={CalendarDays} title={done.length && !sorted.some((m) => m.status === 'agendado') ? 'Partidas' : 'Próximas partidas'} to="/partidas">
          <UnderTabs className="px-2" value={current} onChange={setTab}
            tabs={[...rounds.map((r) => ({ value: `r${r}`, label: `${r}ª rodada` })), ...(sorted.some((m) => KNOCKOUT.includes(m.phase)) ? [{ value: 'mm', label: 'Mata-mata' }] : [])]} />
          <div key={current} className="divide-y divide-line/50 stagger">{tabMatches.length ? tabMatches.map((m, i) => <div key={m.id} style={{ '--i': i }}>{line(m)}</div>) : <Empty>Sem jogos nesta rodada.</Empty>}</div>
          {edition.starts_at && !started && <p className="flex items-center justify-center gap-1.5 text-xs text-prata/60 border-t border-line/60 py-3"><Clock3 size={13} />Abertura prevista para {fmtDate(edition.starts_at, { day: '2-digit', month: '2-digit' })} às {fmtTime(edition.starts_at)}</p>}
        </Panel>

        <Panel icon={BarChart3} title="Classificação geral" to="/classificacao" action="Ver completa">
          <StandingsTable table={table} format={edition.format} compact />
          <ZoneLegend format={edition.format} />
        </Panel>
      </div>

      <TVStrip />

      <div className="grid md:grid-cols-2 gap-4 items-start">
        <GroupsCard teams={teams} groups={groups} />
        <Panel icon={Trophy} title="O campeonato" to="/regulamento" action="Regulamento" bodyClass="px-4 pb-4 space-y-3 text-[15px] text-prata/90">
          <p className="flex items-center gap-3"><CalendarDays size={17} className="text-prata/60" />{edition.starts_at ? fmtDate(edition.starts_at, { day: 'numeric' }) + ' e ' + fmtDate(edition.ends_at || edition.starts_at, { day: 'numeric', month: 'long', year: 'numeric' }) : 'Data a definir'}</p>
          {edition.starts_at && <p className="flex items-center gap-3"><Clock3 size={17} className="text-prata/60" />Abertura prevista às {fmtTime(edition.starts_at)}</p>}
          {edition.venue && <p className="flex items-center gap-3"><MapPin size={17} className="text-prata/60" />{edition.venue}{edition.city ? ` · ${edition.city}` : ''}</p>}
          <p className="flex items-center gap-3"><Crown size={17} className="text-prata/60" />{teams.length} equipes · {ed.rosters.length} atletas · {matches.length} jogos</p>
        </Panel>
      </div>

      {stats.some((x) => x.G || x.A) && <Panel icon={Star} title="Destaques individuais" to="/estatisticas">
        <div className="grid sm:grid-cols-3 gap-px bg-line/40">
          {leaders.map(({ k, l, list }) => (
            <div key={k} className="bg-card px-4 py-3">
              <p className="text-[11px] uppercase tracking-widest text-prata/55 mb-2">{l}</p>
              {list.length ? list.map((s) => (
                <Link to={`/jogador/${s.pid}`} key={s.pid} className="flex items-center gap-3 py-1.5">
                  <span className="w-4 text-prata/60 text-sm">{s.pos}</span>
                  <Avatar player={s.player} size={34} />
                  <div className="min-w-0 flex-1">
                    <p className="text-white text-sm truncate">{s.player.name}</p>
                    <p className="text-[11px] text-prata/60 flex items-center gap-1"><Crest team={teamById.get(s.roster?.team_id)} size={13} />{teamLabel(teamById.get(s.roster?.team_id))}</p>
                  </div>
                  <span className="font-display font-black text-xl text-white">{s.value}</span>
                </Link>
              )) : <p className="text-sm text-prata/50 py-2">Começa a contar com a bola rolando.</p>}
            </div>
          ))}
        </div>
      </Panel>}

      {selection && (
        <Panel icon={Star} title={selection.title} to="/estatisticas?aba=selecao" bodyClass="p-3">
          <SelectionPitch selection={selection} />
        </Panel>
      )}

      <HallStrip />

      {news.length > 0 && (
        <Panel icon={Newspaper} title="Notícias" to="/noticias" bodyClass="divide-y divide-line/60">
          {news.map((n) => (
            <Link key={n.id} to={`/noticia/${n.id}`} className="flex gap-3 px-4 py-3 hover:bg-white/[0.03]">
              {n.image_url ? <img src={n.image_url} alt="" className="w-20 h-16 rounded-lg object-cover shrink-0" loading="lazy" />
                : <div className="flex -space-x-2 shrink-0 pt-1">{teams.slice(0, 4).map((t) => <Crest key={t.id} team={t} size={22} />)}</div>}
              <div className="min-w-0"><p className="text-white font-semibold leading-snug">{n.title}</p>
                {n.body && <p className="text-sm text-prata/70 line-clamp-2 mt-0.5">{n.body.replace(/[#*_>]/g, "")}</p>}
                <p className="text-xs text-prata/50 mt-1">{fmtDate(n.published_at, { day: '2-digit', month: 'long' })}</p></div>
            </Link>
          ))}
        </Panel>
      )}

      <SponsorWall editionId={edition.id} />

      <section className="flex flex-wrap gap-2 pt-1">
        {social.instagram && <a className="btn-ghost" href={social.instagram} target="_blank" rel="noreferrer">Instagram</a>}
        {social.youtube && <a className="btn-ghost" href={social.youtube} target="_blank" rel="noreferrer">YouTube</a>}
        {social.tiktok && <a className="btn-ghost" href={social.tiktok} target="_blank" rel="noreferrer">TikTok</a>}
      </section>
    </div>
  )
}

export function SelectionPitch({ selection }) {
  const { data } = useData()
  const ed = useEdition(selection.edition_id)
  const items = data.selection_players.filter((s) => s.selection_id === selection.id).map((s) => {
    const r = ed.rosters.find((x) => x.player_id === s.player_id)
    const team = ed.teamById.get(r?.team_id)
    return { player: ed.playerById.get(s.player_id), role: s.role, x: s.x, y: s.y, number: r?.number, badge: team ? <Crest team={team} size={18} /> : null }
  }).filter((i) => i.player)
  if (!items.length) return <Empty>Seleção ainda não montada.</Empty>
  return <Pitch items={items} />
}
