import { Link } from 'react-router-dom'
import { CalendarDays, MapPin, Trophy } from 'lucide-react'
import { useData, useEdition } from '../lib/store'
import { bracket, isDone, isLive, matchOrder, ranking } from '../lib/compute'
import { fmtDate } from '../lib/format'
import { Avatar, Card, Countdown, Crest, Empty, MatchRow, SectionTitle, StandingsTable, ZoneLegend } from '../components/ui'
import Pitch from '../components/Pitch'
import { SponsorWall } from './parts'

export default function Home() {
  const { data, settings } = useData()
  const ed = useEdition()
  const { edition, matches, events, teamById, table, stats } = ed
  if (!edition) return <Empty>Nenhuma edição cadastrada ainda.</Empty>

  const sorted = [...matches].sort(matchOrder)
  const live = sorted.filter(isLive)
  const done = sorted.filter(isDone)
  const next = sorted.filter((m) => m.status === 'agendado').slice(0, 4)
  const last = done.slice(-4).reverse()
  const progress = matches.length ? Math.round((done.length / matches.length) * 100) : 0
  const started = (edition.starts_at && Date.parse(edition.starts_at) <= Date.now()) || matches.some((m) => isLive(m) || isDone(m))
  const slots = new Map(bracket({ matches, table, events }).map((b) => [b.match.id, b]))
  const row = (m) => {
    const b = slots.get(m.id)
    return <MatchRow key={m.id} match={m} teamById={teamById} events={events} homeId={m.home_team_id || b?.home.teamId} awayId={m.away_team_id || b?.away.teamId}
      provisional={{ home: !m.home_team_id && b?.home.provisional, away: !m.away_team_id && b?.away.provisional }} />
  }

  const leaders = [['G', 'Gols'], ['A', 'Assistências'], ['GA', 'Gols + assist.']].map(([k, l]) => ({ k, l, list: ranking(stats, k).slice(0, 3) }))
  const selection = data.selections.filter((s) => s.edition_id === edition.id && s.published).sort((a, b) => (b.round || 0) - (a.round || 0) || b.created_at.localeCompare(a.created_at))[0]
  const news = data.news.filter((n) => n.published).sort((a, b) => (b.pinned - a.pinned) || b.published_at.localeCompare(a.published_at)).slice(0, 3)
  const social = settings.social || {}

  return (
    <div className="space-y-8">
      {/* capa */}
      <section className="relative overflow-hidden rounded-3xl border border-line bg-gradient-to-br from-royal via-ink to-midnight p-5 sm:p-8">
        <div className="absolute -right-16 -top-16 w-72 h-72 rounded-full bg-eletrico/30 blur-3xl" />
        <div className="relative flex flex-col sm:flex-row gap-5 sm:items-center">
          <img src="./logo.png" alt="Supercopa Racha" className="w-28 h-28 sm:w-36 sm:h-36 drop-shadow-2xl" />
          <div className="space-y-3">
            <div>
              <p className="text-xs uppercase tracking-[0.25em] text-violeta font-semibold">Edição atual</p>
              <h1 className="font-display font-black italic uppercase text-3xl sm:text-4xl leading-none metal">{edition.subtitle || edition.name}</h1>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-prata/80">
              <span className="flex items-center gap-1.5"><CalendarDays size={15} />{edition.starts_at ? `${fmtDate(edition.starts_at, { day: 'numeric' })} e ${fmtDate(edition.ends_at || edition.starts_at, { day: 'numeric', month: 'long', year: 'numeric' })}` : 'Data a definir'}</span>
              {edition.venue && <span className="flex items-center gap-1.5"><MapPin size={15} />{edition.venue}{edition.city ? ` · ${edition.city}` : ''}</span>}
            </div>
            {!started && edition.starts_at ? <Countdown target={edition.starts_at} /> : (
              <div className="max-w-sm">
                <div className="flex justify-between text-xs text-prata/70 mb-1"><span>Progresso do campeonato</span><span>{done.length}/{matches.length} jogos</span></div>
                <div className="h-2 rounded-full bg-midnight/70 overflow-hidden"><div className="h-full bg-gradient-to-r from-eletrico to-violeta" style={{ width: `${progress}%` }} /></div>
              </div>
            )}
          </div>
        </div>
      </section>

      {live.length > 0 && (
        <section>
          <SectionTitle>Ao vivo agora</SectionTitle>
          <Card className="divide-y divide-line/70 border-red-500/40">{live.map(row)}</Card>
        </section>
      )}

      <div className="grid md:grid-cols-2 gap-8">
        <section>
          <SectionTitle to="/partidas">Próximos jogos</SectionTitle>
          <Card className="divide-y divide-line/70">
            {next.length ? next.map(row) : <Empty>Sem jogos agendados.</Empty>}
          </Card>
        </section>
        <section>
          <SectionTitle to="/partidas">Últimos resultados</SectionTitle>
          <Card className="divide-y divide-line/70">
            {last.length ? last.map(row) : <Empty>Os resultados aparecem aqui assim que a bola rolar.</Empty>}
          </Card>
        </section>
      </div>

      <section>
        <SectionTitle to="/classificacao">Classificação geral</SectionTitle>
        <Card><StandingsTable table={table} format={edition.format} compact /><ZoneLegend format={edition.format} /></Card>
      </section>

      <section>
        <SectionTitle to="/estatisticas">Destaques individuais</SectionTitle>
        <div className="grid sm:grid-cols-3 gap-3">
          {leaders.map(({ k, l, list }) => (
            <Card key={k} className="p-4">
              <p className="text-xs uppercase tracking-widest text-prata/60 mb-3">{l}</p>
              {list.length ? list.map((s) => (
                <Link to={`/jogador/${s.pid}`} key={s.pid} className="flex items-center gap-3 py-1.5">
                  <span className="w-4 text-prata/60 text-sm">{s.pos}</span>
                  <Avatar player={s.player} size={34} />
                  <div className="min-w-0 flex-1">
                    <p className="text-white text-sm truncate">{s.player.name}</p>
                    <p className="text-[11px] text-prata/60 flex items-center gap-1"><Crest team={teamById.get(s.roster?.team_id)} size={12} />{teamById.get(s.roster?.team_id)?.name}</p>
                  </div>
                  <span className="font-display font-black text-xl text-white">{s.value}</span>
                </Link>
              )) : <p className="text-sm text-prata/50">Ainda sem registros.</p>}
            </Card>
          ))}
        </div>
      </section>

      {selection && (
        <section>
          <SectionTitle to="/estatisticas?aba=selecao">{selection.title}</SectionTitle>
          <SelectionPitch selection={selection} />
        </section>
      )}

      {news.length > 0 && (
        <section>
          <SectionTitle to="/noticias">Notícias oficiais</SectionTitle>
          <div className="grid sm:grid-cols-3 gap-3">
            {news.map((n) => (
              <Link key={n.id} to={`/noticia/${n.id}`} className="block bg-card border border-line rounded-2xl overflow-hidden">
                {n.image_url && <img src={n.image_url} alt="" className="w-full aspect-video object-cover" loading="lazy" />}
                <div className="p-4"><p className="text-white font-semibold leading-snug">{n.title}</p><p className="text-xs text-prata/60 mt-1">{fmtDate(n.published_at, { day: '2-digit', month: 'long' })}</p></div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <SponsorWall editionId={edition.id} />

      <section className="flex flex-wrap gap-2">
        {social.instagram && <a className="btn-ghost" href={social.instagram} target="_blank" rel="noreferrer">Instagram</a>}
        {social.youtube && <a className="btn-ghost" href={social.youtube} target="_blank" rel="noreferrer">YouTube</a>}
        {social.tiktok && <a className="btn-ghost" href={social.tiktok} target="_blank" rel="noreferrer">TikTok</a>}
        <Link className="btn-ghost" to="/historico"><Trophy size={16} />Edições anteriores</Link>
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
