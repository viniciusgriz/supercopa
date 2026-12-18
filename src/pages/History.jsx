import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowRight, ChevronRight, Medal, Trophy } from 'lucide-react'
import { useData, useEdition } from '../lib/store'
import { isDone, matchOrder, playerStats, ranking } from '../lib/compute'
import { fmtDate } from '../lib/format'
import { Avatar, Card, Crest, Empty, MatchRow, Panel, SectionTitle, StandingsTable, Tabs, UnderTabs } from '../components/ui'
import { AwardList } from './Awards'

const pad = (n) => String(n ?? '').padStart(2, '0')
const byNewest = (a, b) => b.year - a.year || (b.number || 0) - (a.number || 0)
const periodOf = (e) => {
  if (e.archive?.period) return e.archive.period
  if (!e.starts_at) return String(e.year)
  const d1 = fmtDate(e.starts_at, { day: 'numeric' }), d2 = e.ends_at ? fmtDate(e.ends_at, { day: 'numeric' }) : null
  const my = fmtDate(e.starts_at, { month: 'short', year: 'numeric' }).replace(' de ', ' ')
  return `${d2 && d2 !== d1 ? `${d1}–${d2}` : d1} ${my}`
}
const award = (e, label) => e.archive?.awards?.find((a) => a.label === label)

function useHistory() {
  const { data } = useData()
  const eds = [...data.editions].sort(byNewest)
  const past = eds.filter((e) => !e.is_current)
  const current = eds.find((e) => e.is_current)
  const champs = new Set(past.map((e) => e.champion_name || data.teams.find((t) => t.id === e.champion_team_id)?.name).filter(Boolean))
  return { eds, past, current, champs, data }
}

// Faixa do Hall da fama para a página inicial.
export function HallStrip() {
  const { past, data } = useHistory()
  if (!past.length) return null
  return (
    <section className="rounded-2xl border border-ouro/25 bg-gradient-to-b from-[#16120a] to-[#0b0a08] overflow-hidden">
      <div className="flex items-center gap-2 px-4 pt-4 pb-3">
        <Trophy size={18} className="text-ouro" />
        <h2 className="font-semibold text-white text-[17px] flex-1">Hall da fama</h2>
        <Link to="/historico" className="text-sm text-ouro">Ver história</Link>
      </div>
      <div className="flex gap-3 overflow-x-auto no-scrollbar px-4 pb-4 snap-x">
        {past.map((e) => (
          <Link key={e.id} to={`/historico/${e.id}`} className="snap-start shrink-0 w-40 rounded-xl overflow-hidden bg-black/40 border border-white/10">
            <div className="relative h-28">
              {e.cover_url ? <img src={e.cover_url} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full bg-white/5" />}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
              <span className="absolute top-2 left-2 text-[10px] font-bold tracking-widest text-ouro2 bg-black/50 rounded px-1.5 py-0.5">{pad(e.number)}</span>
            </div>
            <div className="p-2.5">
              <p className="text-[10px] uppercase tracking-widest text-prata/55">{periodOf(e)}</p>
              <p className="text-white text-sm font-semibold leading-tight truncate">{(e.subtitle || e.name).replace(/ \d{4}$/, '')}</p>
              <p className="text-xs text-ouro2 mt-1 flex items-center gap-1 truncate"><Trophy size={11} />{e.champion_name || data.teams.find((t) => t.id === e.champion_team_id)?.name || 'A confirmar'}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}

export function History() {
  const { past, current, champs, data } = useHistory()
  const { settings } = useData()
  const sel = settings.selecao_historica
  const hasRanking = data.editions.some((e) => e.confirmed)
  const [tab, setTab] = useState('edicoes')
  const first = past.length ? Math.min(...past.map((e) => e.year)) : null
  return (
    <div className="space-y-4">
      <section className="relative overflow-hidden rounded-3xl border border-ouro/25 bg-[#0c0b09] p-5 sm:p-8">
        <div className="absolute -right-20 -top-24 w-80 h-80 rounded-full bg-ouro/20 blur-3xl" />
        <p className="relative flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.22em] text-ouro"><span className="w-5 h-0.5 bg-ouro" />Hall da fama{first ? ` · desde ${first}` : ''}</p>
        <h1 className="relative font-display font-black italic uppercase text-[2.3rem] sm:text-5xl leading-[0.92] text-white mt-3">Cada edição,<br /><span className="gold">um novo mundo.</span></h1>
        <p className="relative text-prata/75 text-sm mt-3 max-w-md">Campeões, artilheiros e os nomes que fizeram cada Supercopa, do primeiro racha até hoje.</p>
        <div className="relative grid grid-cols-3 gap-px mt-5 rounded-xl overflow-hidden bg-white/10">
          {[[past.length, 'edições disputadas'], [champs.size, 'campeões diferentes'], [current ? `${current.number}ª` : '-', current ? 'edição em jogo' : 'próxima edição']].map(([v, l]) => (
            <div key={l} className="bg-[#0c0b09] px-3 py-3">
              <div className="font-display font-black text-2xl text-ouro2">{v}</div>
              <div className="text-[11px] text-prata/60 leading-tight">{l}</div>
            </div>
          ))}
        </div>
      </section>

      <UnderTabs value={tab} onChange={setTab} tabs={[{ value: 'edicoes', label: 'Edições' }, ...(sel?.players?.length ? [{ value: 'selecao', label: 'Seleção histórica' }] : []), ...(hasRanking ? [{ value: 'ranking', label: 'Ranking' }] : [])]} />

      {tab === 'edicoes' && (
        <div className="space-y-3">
          {current && (
            <Link to="/" className="flex items-center gap-4 rounded-2xl border border-violeta/40 bg-gradient-to-r from-royal to-ink p-4">
              <img src="./logo.png" alt="" className="w-14 h-14" />
              <div className="flex-1 min-w-0">
                <p className="text-[11px] uppercase tracking-widest text-violeta font-bold">{pad(current.number)} · {current.status === 'encerrada' ? 'encerrada' : 'em breve'}</p>
                <p className="font-display font-black italic uppercase text-white text-lg leading-tight">{current.subtitle || current.name}</p>
                <p className="text-xs text-prata/70">{periodOf(current)}</p>
              </div>
              <ChevronRight className="text-prata/60" />
            </Link>
          )}
          <div className="grid sm:grid-cols-2 gap-3">
            {past.map((e) => <EditionCard key={e.id} e={e} />)}
          </div>
        </div>
      )}
      {tab === 'selecao' && <HallSelection sel={sel} />}
      {tab === 'ranking' && <AllTime />}
    </div>
  )
}

function EditionCard({ e }) {
  const { data } = useData()
  const champ = e.champion_name || data.teams.find((t) => t.id === e.champion_team_id)?.name
  const rows = [['Campeão', champ], ['Artilheiro', award(e, 'Artilheiro') && [award(e, 'Artilheiro').name, award(e, 'Artilheiro').detail].filter(Boolean).join(' · ')], ['Melhor jogador', award(e, 'Melhor jogador')?.name]]
  return (
    <Link to={`/historico/${e.id}`} className="block rounded-2xl overflow-hidden border border-ouro/20 bg-[#0e0d0b] hover:border-ouro/50 transition">
      <div className="relative aspect-[5/4]">
        {e.cover_url ? <img src={e.cover_url} alt="" className="absolute inset-0 w-full h-full object-cover" loading="lazy" /> : <div className="absolute inset-0 bg-white/5" />}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0e0d0b] via-transparent to-transparent" />
      </div>
      <div className="px-4 pb-4 -mt-6 relative">
        <div className="flex justify-between items-baseline">
          <span className="font-display font-black text-ouro text-lg">{pad(e.number)}</span>
          <span className="text-[11px] uppercase tracking-[0.2em] text-prata/55">{periodOf(e)}</span>
        </div>
        <p className="font-display italic font-black uppercase text-white text-[clamp(1.3rem,6.4vw,1.5rem)] leading-tight mt-1 break-words">{(e.subtitle || e.name).replace(/ \d{4}$/, '')}</p>
        <div className="mt-3 divide-y divide-white/10 border-t border-white/10">
          {rows.map(([l, v]) => (
            <div key={l} className="flex justify-between gap-3 py-2 text-sm">
              <span className="text-[11px] uppercase tracking-widest text-prata/50 pt-0.5">{l}</span>
              <span className={`text-right font-semibold ${v ? 'text-white' : 'text-prata/40 font-normal'}`}>{v || 'Em confirmação'}</span>
            </div>
          ))}
        </div>
        <p className="text-xs text-ouro mt-2 flex items-center gap-1">Ver edição completa <ArrowRight size={13} /></p>
      </div>
    </Link>
  )
}

function HallSelection({ sel }) {
  return (
    <div>
      <p className="text-sm text-prata/70 mb-3">{sel.subtitle}. Percentual de votos de cada eleito na sua posição.</p>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {sel.players.map((p) => (
          <div key={p.name} className="rounded-2xl overflow-hidden border border-ouro/20 bg-[#0e0d0b]">
            <div className="relative aspect-[4/5]">
              <img src={p.photo} alt={p.name} className="absolute inset-0 w-full h-full object-cover" loading="lazy" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0e0d0b] via-transparent to-transparent" />
              <span className="absolute top-2 left-2 text-[10px] uppercase tracking-widest font-bold bg-black/60 text-ouro2 rounded px-1.5 py-0.5">{p.position}</span>
            </div>
            <div className="px-3 pb-3 -mt-5 relative">
              <p className="font-display font-black italic uppercase text-white text-xl leading-none">{p.name}</p>
              <div className="mt-2 h-1.5 rounded-full bg-white/10 overflow-hidden"><div className="h-full bg-gradient-to-r from-ouro to-ouro2" style={{ width: `${p.pct}%` }} /></div>
              <p className="text-[11px] text-prata/60 mt-1">{p.pct}% · {p.votes} de {p.total} votos</p>
              <div className="flex flex-wrap gap-1 mt-2">{p.lines.map((l) => <span key={l} className="text-[10px] px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-prata/85">{l}</span>)}</div>
            </div>
          </div>
        ))}
      </div>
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
  const list = ranking(rows, k)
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
      <p className="text-xs text-prata/50 mt-3">Soma apenas as edições com súmulas conferidas na plataforma: {confirmed.map((e) => e.year).join(', ')}.</p>
    </div>
  )
}

export function HistoryEdition() {
  const { id } = useParams()
  const { data } = useData()
  const e = data.editions.find((x) => x.id === id)
  if (!e) return <Empty>Edição não encontrada.</Empty>
  return e.archive ? <ArchiveEdition e={e} /> : <LiveEdition id={id} />
}

function ArchiveEdition({ e }) {
  const a = e.archive
  const tabs = [
    a.groups?.length && { value: 'tabela', label: 'Classificação' },
    a.scorers?.length && { value: 'gols', label: 'Artilharia' },
    a.assists?.length && { value: 'assist', label: 'Assistências' },
    a.knockout?.length && { value: 'mata', label: 'Mata-mata' },
  ].filter(Boolean)
  const [tab, setTab] = useState(tabs[0]?.value)
  const champ = e.champion_name
  return (
    <div className="space-y-4">
      <Link to="/historico" className="text-sm text-prata/70">← Hall da fama</Link>
      <section className="relative overflow-hidden rounded-3xl border border-ouro/25 bg-[#0c0b09]">
        {e.cover_url && <img src={e.cover_url} alt="" className="w-full aspect-[4/3] sm:aspect-[16/8] object-cover" />}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0c0b09] via-[#0c0b09]/20 to-transparent" />
        <div className="absolute bottom-0 inset-x-0 p-5">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-ouro">Edição {pad(e.number)} · {a.period}</p>
          <h1 className="font-display font-black italic uppercase text-white text-[clamp(1.7rem,8.4vw,3rem)] leading-[0.95] mt-1 break-words">{(e.subtitle || e.name).replace(/ \d{4}$/, '')}</h1>
        </div>
      </section>

      <section className="rounded-2xl border border-ouro/25 bg-[#0e0d0b] p-5">
        <p className="text-[11px] uppercase tracking-[0.22em] text-ouro font-bold mb-2">{a.final ? 'Final' : 'Campeão'}</p>
        {a.final ? (
          <div className="flex items-center gap-3 text-white">
            <span className="font-display font-black italic uppercase text-lg flex-1 text-right">{a.final.home}</span>
            <span className="font-display font-black text-4xl gold">{a.final.score.replace(' × ', '×')}</span>
            <span className="font-display font-black italic uppercase text-lg flex-1">{a.final.away}</span>
          </div>
        ) : (
          <p className="flex items-center gap-3 font-display font-black italic uppercase text-3xl text-white"><Trophy className="text-ouro" size={30} />{champ || 'A confirmar'}</p>
        )}
        {a.final && champ && <p className="text-xs uppercase tracking-widest text-prata/60 mt-3 text-center">Campeão · <span className="text-ouro2">{champ}</span></p>}
        {a.final_note && <p className="text-xs text-prata/55 mt-2">{a.final_note}</p>}
        {a.champion_squad && <p className="text-sm text-prata/75 mt-3"><span className="text-prata/50">Elenco campeão:</span> {a.champion_squad}</p>}
      </section>

      {a.awards?.filter((x) => x.label !== 'Campeão').length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {a.awards.filter((x) => x.label !== 'Campeão').map((w) => (
            <div key={w.label} className="rounded-xl border border-white/10 bg-[#0e0d0b] px-3 py-3">
              <p className="text-[10px] uppercase tracking-[0.18em] text-ouro font-bold flex items-center gap-1"><Medal size={12} />{w.label}</p>
              <p className="font-display font-black italic uppercase text-white text-lg leading-tight mt-1">{w.name}</p>
              {w.detail && <p className="text-xs text-prata/60">{w.detail}</p>}
            </div>
          ))}
        </div>
      )}
      {a.pending && <p className="text-sm text-prata/60">{a.pending}</p>}

      {tabs.length > 0 && (
        <section className="rounded-2xl overflow-hidden border border-white/10 bg-[#0e0d0b]">
          <UnderTabs value={tab} onChange={setTab} tabs={tabs} className="px-2 [&_button]:border-b-2 [&_.border-violeta]:border-ouro" />
          {tab === 'tabela' && a.groups.map((g) => (
            <div key={g.name} className="overflow-x-auto no-scrollbar">
              {a.groups.length > 1 && <p className="px-4 pt-4 pb-1 text-xs uppercase tracking-[0.2em] text-prata/60">{g.name}</p>}
              <table className="w-full text-sm tabular-nums">
                <thead><tr className="text-[11px] text-prata/50"><th className="text-left font-normal pl-4 py-2 w-6">#</th><th className="text-left font-normal">Equipe</th>{g.cols.map((c) => <th key={c} className={`font-normal px-1.5 ${c === 'P' ? 'text-white' : ''}`}>{c}</th>)}</tr></thead>
                <tbody>
                  {g.rows.map((r, i) => (
                    <tr key={r.team} className="border-t border-white/5">
                      <td className="pl-4 py-2.5 text-ouro font-bold">{i + 1}</td>
                      <td className="text-white font-semibold whitespace-nowrap pr-2">{r.team}</td>
                      {g.cols.map((c) => <td key={c} className={`text-center px-1.5 ${c === 'P' ? 'text-white font-bold' : 'text-prata/80'}`}>{c === 'SG' && r[c] > 0 ? `+${r[c]}` : r[c]}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
          {(tab === 'gols' || tab === 'assist') && (
            <ol>
              {(tab === 'gols' ? a.scorers : a.assists).map(([n, t, v], i, arr) => {
                const pos = arr.findIndex((x) => x[2] === v) + 1
                return (
                  <li key={n + t} className="flex items-center gap-3 px-4 py-2.5 border-t border-white/5 first:border-0">
                    <span className="w-6 font-display font-black text-ouro">{pad(pos)}</span>
                    <span className="flex-1 font-display italic font-black uppercase text-white">{n}</span>
                    <span className="text-xs uppercase text-prata/55">{t}</span>
                    <span className="w-16 text-right text-sm font-bold text-white">{v} {tab === 'gols' ? (v === 1 ? 'gol' : 'gols') : 'assist.'}</span>
                  </li>
                )
              })}
            </ol>
          )}
          {tab === 'mata' && (
            <div className="divide-y divide-white/5">
              {a.knockout.map((k) => (
                <div key={k.label} className="px-4 py-3">
                  <p className="text-[11px] uppercase tracking-widest text-prata/55 mb-1 text-center">{k.label}</p>
                  <div className="flex items-center gap-3"><span className="flex-1 text-right text-white font-semibold">{k.home}</span><span className="font-display font-black text-xl text-white">{k.score.replace(' × ', '×')}</span><span className="flex-1 text-white font-semibold">{k.away}</span></div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
      {a.source && <p className="text-xs text-prata/45">Números transcritos do arquivo oficial ({a.source}).</p>}
    </div>
  )
}

function LiveEdition({ id }) {
  const { data } = useData()
  const ed = useEdition(id)
  const [tab, setTab] = useState('resumo')
  const e = ed.edition
  const champ = ed.teamById.get(e.champion_team_id), vice = ed.teamById.get(e.runner_up_team_id)
  const media = data.media.filter((m) => m.edition_id === id).sort((a, b) => a.sort - b.sort)
  return (
    <div className="space-y-5">
      <Link to="/historico" className="text-sm text-prata/70">← Hall da fama</Link>
      <h1 className="font-display font-black italic uppercase text-[2rem] text-white leading-none">{e.subtitle || e.name}</h1>
      {(champ || e.champion_name) && (
        <Card className="p-5 flex items-center gap-4">
          <Trophy className="text-ouro" size={36} />
          <div><p className="text-xs uppercase tracking-widest text-ouro2">Campeão</p><p className="text-white font-display font-black italic uppercase text-xl flex items-center gap-2">{champ && <Crest team={champ} size={28} />}{champ?.name || e.champion_name}</p>
            {(vice || e.runner_up_name) && <p className="text-sm text-prata/70">Vice: {vice?.name || e.runner_up_name}</p>}</div>
        </Card>
      )}
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'resumo', label: 'Equipes' }, { value: 'jogos', label: 'Resultados' }, { value: 'stats', label: 'Estatísticas' }, { value: 'premios', label: 'Premiações' }, { value: 'midia', label: 'Fotos e vídeos' }]} />
      {tab === 'resumo' && (ed.table.some((r) => r.J) ? <Card><StandingsTable table={ed.table} format={e.format} compact /></Card> : <Empty>Os dados completos desta edição ainda não foram cadastrados.</Empty>)}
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
