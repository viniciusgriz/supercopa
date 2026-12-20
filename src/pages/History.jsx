import { useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowRight, Award, ChevronRight, Images, Medal, Search, Trophy, Users } from 'lucide-react'
import { useData, useEdition } from '../lib/store'
import { isDone, matchOrder, ranking } from '../lib/compute'
import { fmtDate, initials } from '../lib/format'
import { buildAcervo, edTitle, norm, rankBy } from '../lib/acervo'
import { Avatar, Card, Crest, Empty, MatchRow, SectionTitle, StandingsTable, Tabs, UnderTabs } from '../components/ui'
import { AwardList } from './Awards'

const pad = (n) => String(n ?? '').padStart(2, '0')
const listNums = (ns) => (ns.length > 2 && ns[ns.length - 1] - ns[0] === ns.length - 1 ? `${ns[0]} a ${ns[ns.length - 1]}` : ns.length > 1 ? `${ns.slice(0, -1).join(', ')} e ${ns[ns.length - 1]}` : `${ns[0]}`)
const edsLabel = (r) => `${r.edCount} ${r.edKnown ? (r.edCount === 1 ? 'participação' : 'participações') : r.edCount === 1 ? 'edição com registro' : 'edições com registro'}`
const byNewest = (a, b) => (b.number || 0) - (a.number || 0) || b.year - a.year
const periodOf = (e) => {
  if (e.archive?.period) return e.archive.period
  if (!e.starts_at) return String(e.year)
  const d1 = fmtDate(e.starts_at, { day: 'numeric' }), d2 = e.ends_at ? fmtDate(e.ends_at, { day: 'numeric' }) : null
  const my = fmtDate(e.starts_at, { month: 'short', year: 'numeric' }).replace(' de ', ' ').replace('.', '')
  return `${d2 && d2 !== d1 ? `${d1}–${d2}` : d1} ${my}`
}
const award = (e, label) => e.archive?.awards?.find((a) => a.label === label && !a.hidden)
const champOf = (e, teams) => e.champion_name || teams.find((t) => t.id === e.champion_team_id)?.name

export function useAcervo() {
  const { data, settings } = useData()
  const ed = useEdition()
  return useMemo(() => buildAcervo({ editions: data.editions, settings, players: data.players, current: ed.edition, currentStats: ed.stats, currentTeams: ed.teams }), [data, settings, ed])
}

// Link para o jogador: perfil da plataforma se ele estiver cadastrado, senão a ficha do acervo.
export function PlayerName({ name, acervo, className = '' }) {
  const r = acervo.byKey.get(norm(acervo.canon(name)))
  const to = r?.player ? `/jogador/${r.player.id}` : r ? `/acervo/${r.slug}` : null
  return to ? <Link to={to} className={`hover:underline ${className}`}>{name}</Link> : <span className={className}>{name}</span>
}

function Initials({ name, size = 36, photo }) {
  if (photo) return <img src={photo} alt="" className="rounded-full object-cover shrink-0" style={{ width: size, height: size }} />
  return <span className="rounded-full bg-royal border border-white/10 grid place-items-center text-white font-semibold shrink-0" style={{ width: size, height: size, fontSize: size * 0.36 }}>{initials(name)}</span>
}

function HistoryHero({ compact }) {
  const { data } = useData()
  const past = data.editions.filter((e) => !e.is_current)
  const first = past.length ? Math.min(...past.map((e) => e.year)) : null
  return (
    <section className={`relative overflow-hidden rounded-3xl border border-white/10 ${compact ? 'min-h-[220px]' : 'min-h-[300px]'}`}>
      <img src="./historia/turma.jpg" alt="Turma da Supercopa reunida no campo" className="absolute inset-0 w-full h-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#070b2b] via-[#070b2b]/70 to-[#070b2b]/10" />
      <div className="relative h-full flex flex-col justify-end p-5 pt-24">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-violeta">Barra de São Miguel{first ? ` · desde ${first}` : ''}</p>
        <h1 className="font-display font-black italic uppercase text-white text-[2.1rem] sm:text-5xl leading-[0.95] mt-1">História da Supercopa</h1>
        {!compact && <p className="text-prata/85 text-sm mt-2 max-w-lg">Um racha entre amigos que virou campeonato: a cada edição, novas camisas, novos campeões e novos nomes no acervo.</p>}
        {compact && <p className="text-sm text-prata/80 mt-1 flex items-center gap-1">Edições, campeões e rankings de todos os tempos <ArrowRight size={14} /></p>}
      </div>
    </section>
  )
}

// Bloco da página inicial.
export function HallStrip() {
  const { data } = useData()
  const past = data.editions.filter((e) => !e.is_current).sort(byNewest)
  if (!past.length) return null
  return (
    <section className="space-y-3">
      <Link to="/historico" className="block"><HistoryHero compact /></Link>
      <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x -mx-4 px-4">
        {past.map((e) => (
          <Link key={e.id} to={`/historico/${e.id}`} className="snap-start shrink-0 w-40 rounded-xl overflow-hidden panel">
            <div className="relative h-24">
              {e.cover_url ? <img src={e.cover_url} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full bg-white/5" />}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
              <span className="absolute top-2 left-2 text-[10px] font-bold tracking-widest text-white bg-black/50 rounded px-1.5 py-0.5">{pad(e.number)}</span>
            </div>
            <div className="p-2.5">
              <p className="text-[10px] uppercase tracking-widest text-prata/55">{periodOf(e)}</p>
              <p className="text-white text-sm font-semibold leading-tight truncate">{edTitle(e)}</p>
              <p className="text-xs text-ouro2 mt-1 flex items-center gap-1 truncate"><Trophy size={11} />{champOf(e, data.teams) || 'Em confirmação'}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}

const TABS = [{ value: 'edicoes', label: 'Edições' }, { value: 'rankings', label: 'Rankings' }, { value: 'jogadores', label: 'Jogadores' }, { value: 'premiados', label: 'Premiados' }, { value: 'selecao', label: 'Seleção histórica' }]

export function History() {
  const [params, setParams] = useSearchParams()
  const tab = params.get('aba') || 'edicoes'
  const acervo = useAcervo()
  const { data, settings } = useData()
  const eds = [...data.editions].sort(byNewest)
  const current = eds.find((e) => e.is_current)
  const past = eds.filter((e) => !e.is_current)
  const champs = new Set(past.map((e) => champOf(e, data.teams)).filter(Boolean))
  return (
    <div className="space-y-4">
      <HistoryHero />
      <div className="grid grid-cols-3 gap-px rounded-2xl overflow-hidden bg-line/60 border border-line">
        {[[past.length, 'edições disputadas'], [champs.size, 'campeões diferentes'], [acervo.list.filter((r) => r.edCount).length, 'jogadores no acervo']].map(([v, l]) => (
          <div key={l} className="bg-card px-3 py-3">
            <div className="font-display font-black text-2xl text-white">{v}</div>
            <div className="text-[11px] text-prata/60 leading-tight">{l}</div>
          </div>
        ))}
      </div>
      <UnderTabs value={tab} onChange={(v) => setParams({ aba: v }, { replace: true })} tabs={TABS} />

      {tab === 'edicoes' && (
        <div className="space-y-3">
          {current && (
            <Link to="/" className="flex items-center gap-4 rounded-2xl border border-violeta/40 bg-gradient-to-r from-royal to-ink p-4">
              <img src="./logo.png" alt="" className="w-14 h-14" />
              <div className="flex-1 min-w-0">
                <p className="text-[11px] uppercase tracking-widest text-violeta font-bold">{current.number}ª edição · {current.status === 'encerrada' ? 'encerrada' : 'em breve'}</p>
                <p className="font-display font-black italic uppercase text-white text-lg leading-tight">{current.subtitle || current.name}</p>
                <p className="text-xs text-prata/70">{periodOf(current)}</p>
              </div>
              <ChevronRight className="text-prata/60" />
            </Link>
          )}
          <div className="grid sm:grid-cols-2 gap-3">{past.map((e) => <EditionCard key={e.id} e={e} acervo={acervo} />)}</div>
        </div>
      )}
      {tab === 'rankings' && <Rankings acervo={acervo} />}
      {tab === 'jogadores' && <Directory acervo={acervo} />}
      {tab === 'premiados' && <Winners eds={past} acervo={acervo} />}
      {tab === 'selecao' && (settings.selecao_historica?.players?.length ? <HallSelection sel={settings.selecao_historica} acervo={acervo} /> : <Empty>Seleção ainda não cadastrada.</Empty>)}
    </div>
  )
}

function EditionCard({ e, acervo }) {
  const { data } = useData()
  const art = award(e, 'Artilheiro')
  const rows = [['Campeão', champOf(e, data.teams)], ['Artilheiro', art && [art.name, art.detail].filter(Boolean).join(' · '), art?.name], ['Melhor jogador', award(e, 'Melhor jogador')?.name, award(e, 'Melhor jogador')?.name]]
  return (
    <Link to={`/historico/${e.id}`} className="block panel overflow-hidden hover:border-violeta/50 transition">
      <div className="relative aspect-[16/10]">
        {e.cover_url ? <img src={e.cover_url} alt="" className="absolute inset-0 w-full h-full object-cover" loading="lazy" /> : <div className="absolute inset-0 bg-white/5" />}
        <div className="absolute inset-0 bg-gradient-to-t from-card via-transparent to-transparent" />
      </div>
      <div className="px-4 pb-4 -mt-5 relative">
        <p className="text-[11px] uppercase tracking-[0.18em] text-violeta font-bold flex items-center gap-1.5"><CalendarMini />{periodOf(e)} · {e.number}ª edição</p>
        <p className="font-display italic font-black uppercase text-white text-[clamp(1.2rem,6vw,1.55rem)] leading-tight mt-1">{edTitle(e)}</p>
        <div className="mt-2 divide-y divide-white/10 border-t border-white/10">
          {rows.map(([l, v]) => (
            <div key={l} className="flex justify-between gap-3 py-2 text-sm">
              <span className="text-[11px] uppercase tracking-widest text-prata/50 pt-0.5">{l}</span>
              <span className={`text-right font-semibold ${v ? 'text-white' : 'text-prata/40 font-normal'}`}>{v || 'Em confirmação'}</span>
            </div>
          ))}
        </div>
        <p className="text-xs text-violeta mt-2 flex items-center gap-1">Ver edição completa <ArrowRight size={13} /></p>
      </div>
    </Link>
  )
}
const CalendarMini = () => <span className="w-1.5 h-1.5 rounded-full bg-violeta inline-block" />

const RANKS = [['G', 'Gols', 'gols'], ['A', 'Assistências', 'assist.'], ['GA', 'Gols + assist.', 'G+A'], ['mvp', 'MVPs', 'MVP'], ['art', 'Artilharias', 'artilh.'], ['T', 'Títulos', 'títulos']]

function Rankings({ acervo }) {
  const [k, setK] = useState('G')
  const list = rankBy(acervo.list, k)
  const [all, setAll] = useState(false)
  const cfg = RANKS.find((r) => r[0] === k)
  const note = k === 'T'
    ? `Elenco campeão completo: ${acervo.titleEds.map(edTitle).join(', ') || 'nenhum ainda'}. ${acervo.titleEdsPartial.length ? `Em ${acervo.titleEdsPartial.map(edTitle).join(', ')}, conta quem marcou ou deu assistência pelo campeão. ` : ''}Para a seleção histórica, vale o total de títulos publicado em julho de 2025.`
    : k === 'mvp' || k === 'art' ? 'Prêmios de melhor jogador e de artilheiro de cada edição.'
      : `Soma completa de ${acervo.complete.map(edTitle).join(', ')}. Das edições 1 a 3 entram os artilheiros, a parcial do 1º dia do Brasileirão e, para quem está na seleção histórica, o total publicado em julho de 2025 menos o que já está detalhado. A edição 2027 entra sozinha conforme os jogos acontecem.`
  return (
    <div className="space-y-3">
      <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4">
        {RANKS.map(([v, l]) => <button key={v} onClick={() => { setK(v); setAll(false) }} className={`px-3.5 py-1.5 rounded-full text-sm whitespace-nowrap border ${k === v ? 'bg-white text-midnight border-white font-semibold' : 'border-line text-prata/80'}`}>{l}</button>)}
      </div>
      <Card className="overflow-hidden">
        {list.length === 0 && <Empty>Sem registros ainda.</Empty>}
        {(all ? list : list.slice(0, 20)).map((r) => (
          <Link key={r.key} to={r.player ? `/jogador/${r.player.id}` : `/acervo/${r.slug}`} className="flex items-center gap-3 px-4 py-2.5 border-b border-line/60 last:border-0 hover:bg-white/[0.03]">
            <span className={`w-6 text-sm font-bold ${r.pos <= 3 ? 'text-ouro2' : 'text-prata/50'}`}>{r.pos}º</span>
            <Initials name={r.name} size={36} photo={r.selecao?.photo} />
            <div className="flex-1 min-w-0">
              <p className="text-white font-semibold truncate">{r.name}</p>
              <p className="text-[11px] text-prata/55 truncate">{edsLabel(r)}{k === 'GA' ? ` · ${r.G} G · ${r.A} A` : ''}</p>
            </div>
            <span className="font-display font-black text-xl text-white tabular-nums">{r.value}</span>
          </Link>
        ))}
      </Card>
      {list.length > 20 && <button className="btn-ghost w-full" onClick={() => setAll(!all)}>{all ? 'Mostrar menos' : `Ver todos (${list.length})`}</button>}
      <p className="text-xs text-prata/55">{note}</p>
    </div>
  )
}

function Directory({ acervo }) {
  const [q, setQ] = useState('')
  const list = acervo.list.filter((r) => r.edCount || r.selecao).filter((r) => !q || norm(r.name).includes(norm(q)) || [...r.aka].some((a) => norm(a).includes(norm(q))))
    .sort((a, b) => b.GA - a.GA || a.name.localeCompare(b.name))
  return (
    <div className="space-y-3">
      <label className="flex items-center gap-2 panel px-3"><Search size={17} className="text-prata/50" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar nome ou apelido" className="!border-0 !bg-transparent !px-0" /></label>
      <Card className="overflow-hidden">
        {list.length === 0 && <Empty>Ninguém com esse nome no acervo.</Empty>}
        {list.slice(0, 200).map((r) => (
          <Link key={r.key} to={r.player ? `/jogador/${r.player.id}` : `/acervo/${r.slug}`} className="flex items-center gap-3 px-4 py-2.5 border-b border-line/60 last:border-0 hover:bg-white/[0.03]">
            <Initials name={r.name} size={38} photo={r.selecao?.photo} />
            <div className="flex-1 min-w-0">
              <p className="text-white font-semibold truncate">{r.name}{r.player && <span className="ml-2 text-[10px] uppercase tracking-wider text-violeta">2027</span>}</p>
              <p className="text-[11px] text-prata/55 truncate">{[r.aka.size ? [...r.aka].slice(0, 2).join(', ') : null, edsLabel(r), r.selecao && 'seleção histórica'].filter(Boolean).join(' · ')}</p>
            </div>
            <span className="text-xs text-prata/70 tabular-nums">{r.G} G · {r.A} A</span>
          </Link>
        ))}
      </Card>
    </div>
  )
}

const WIN_ROWS = ['Campeão', 'Artilheiro', 'Melhor jogador', 'Melhor goleiro', 'Revelação', 'Puskás', 'Melhor da final']

function Winners({ eds, acervo }) {
  const { data } = useData()
  return (
    <div className="space-y-3">
      {eds.map((e) => (
        <Card key={e.id} className="overflow-hidden">
          <Link to={`/historico/${e.id}`} className="flex items-center gap-3 px-4 pt-4 pb-2">
            <span className="font-display font-black text-violeta">{pad(e.number)}</span>
            <span className="font-display italic font-black uppercase text-white flex-1 truncate">{edTitle(e)}</span>
            <span className="text-[11px] uppercase tracking-widest text-prata/50">{periodOf(e)}</span>
          </Link>
          <div className="divide-y divide-line/50">
            {WIN_ROWS.map((l) => {
              const w = l === 'Campeão' ? { name: champOf(e, data.teams) } : award(e, l)
              if (!w?.name && !['Campeão', 'Artilheiro', 'Melhor jogador', 'Melhor goleiro'].includes(l)) return null
              return (
                <div key={l} className="flex items-center justify-between gap-3 px-4 py-2 text-sm">
                  <span className="text-prata/60 flex items-center gap-1.5">{l === 'Campeão' ? <Trophy size={13} className="text-ouro" /> : <Medal size={13} className="text-prata/40" />}{l}</span>
                  {w?.name ? <span className="text-white font-semibold text-right">{l === 'Campeão' ? w.name : <PlayerName name={w.name} acervo={acervo} />}{w.detail ? <span className="text-prata/60 font-normal"> · {w.detail}</span> : ''}</span>
                    : <span className="text-prata/35">em confirmação</span>}
                </div>
              )
            })}
          </div>
        </Card>
      ))}
    </div>
  )
}

function HallSelection({ sel, acervo }) {
  return (
    <div>
      <p className="text-sm text-prata/70 mb-3">{sel.subtitle}. Mais de 300 pessoas votaram; ao lado de cada nome, os votos e os números da época da escolha.</p>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {sel.players.map((p) => {
          const r = acervo.byKey.get(norm(acervo.canon(p.name)))
          const to = r?.player ? `/jogador/${r.player.id}` : r ? `/acervo/${r.slug}` : '#'
          return (
            <Link to={to} key={p.name} className="panel overflow-hidden">
              <div className="relative aspect-[4/5]">
                <img src={p.photo} alt={p.name} className="absolute inset-0 w-full h-full object-cover" loading="lazy" />
                <div className="absolute inset-0 bg-gradient-to-t from-card via-transparent to-transparent" />
                <span className="absolute top-2 left-2 text-[10px] uppercase tracking-widest font-bold bg-black/60 text-white rounded px-1.5 py-0.5">{p.position}</span>
              </div>
              <div className="px-3 pb-3 -mt-5 relative">
                <p className="font-display font-black italic uppercase text-white text-lg leading-none">{p.name}</p>
                <div className="mt-2 h-1.5 rounded-full bg-white/10 overflow-hidden"><div className="h-full bg-gradient-to-r from-eletrico to-violeta" style={{ width: `${p.pct}%` }} /></div>
                <p className="text-[11px] text-prata/60 mt-1">{p.pct}% · {p.votes} de {p.total} votos</p>
                <div className="flex flex-wrap gap-1 mt-2">{p.lines.map((l) => <span key={l} className="text-[10px] px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-prata/85">{l}</span>)}</div>
              </div>
            </Link>
          )
        })}
      </div>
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

function ListBlock({ title, rows, unit, acervo }) {
  const [all, setAll] = useState(false)
  if (!rows?.length) return null
  const shown = all ? rows : rows.slice(0, 10)
  return (
    <section className="panel overflow-hidden">
      <h2 className="px-4 pt-4 pb-2 font-semibold text-white">{title}</h2>
      <ol>
        {shown.map(([n, t, v, flag]) => {
          const pos = rows.findIndex((x) => x[2] === v) + 1
          return (
            <li key={n + t} className="flex items-center gap-3 px-4 py-2 border-t border-line/50">
              <span className={`w-6 text-sm font-bold ${pos <= 3 ? 'text-ouro2' : 'text-prata/50'}`}>{pos}º</span>
              <Initials name={n} size={32} />
              <div className="flex-1 min-w-0"><PlayerName name={n} acervo={acervo} className="text-white font-semibold" />{(t || flag) && <p className="text-[11px] text-prata/55">{[t, flag === 'parcial' && 'parcial do 1º dia'].filter(Boolean).join(' · ')}</p>}</div>
              <span className="text-sm font-bold text-white tabular-nums">{v} {unit(v)}</span>
            </li>
          )
        })}
      </ol>
      {rows.length > 10 && <button onClick={() => setAll(!all)} className="w-full text-sm text-violeta py-3 border-t border-line/50">{all ? 'Mostrar menos' : `Ver todos (${rows.length})`}</button>}
    </section>
  )
}

function ArchiveEdition({ e }) {
  const a = e.archive
  const acervo = useAcervo()
  const awards = (a.awards || []).filter((x) => x.label !== 'Campeão' && !x.hidden)
  return (
    <div className="space-y-4">
      <Link to="/historico" className="text-sm text-prata/70">← Todas as edições</Link>
      <section className="relative overflow-hidden rounded-3xl border border-white/10">
        {e.cover_url && <img src={e.cover_url} alt="" className="w-full aspect-[4/3] sm:aspect-[16/8] object-cover" />}
        <div className="absolute inset-0 bg-gradient-to-t from-[#070b2b] via-[#070b2b]/25 to-transparent" />
        <div className="absolute bottom-0 inset-x-0 p-5">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-violeta">{e.number}ª edição · {a.period}</p>
          <h1 className="font-display font-black italic uppercase text-white text-[clamp(1.4rem,7.2vw,3rem)] leading-[0.95] mt-1">{edTitle(e)}</h1>
          <p className="text-sm mt-1 flex items-center gap-1.5 text-ouro2"><Trophy size={14} />{e.champion_name || 'Campeão em confirmação'}{e.runner_up_name && <span className="text-prata/70"> · Vice {e.runner_up_name}</span>}</p>
        </div>
      </section>

      {a.summary && <p className="text-[15px] leading-relaxed text-prata/90">{a.summary}</p>}

      {(a.final || a.final_note) && (
        <section className="panel p-5">
          <p className="text-[11px] uppercase tracking-[0.22em] text-violeta font-bold mb-2">Final</p>
          {a.final ? (
            <div className="flex items-center gap-3 text-white">
              <span className="font-display font-black italic uppercase text-lg flex-1 text-right">{a.final.home}</span>
              <span className="font-display font-black text-4xl">{a.final.score.replace(' × ', '×')}</span>
              <span className="font-display font-black italic uppercase text-lg flex-1">{a.final.away}</span>
            </div>
          ) : <p className="text-prata/70 text-sm">{a.final_note}</p>}
        </section>
      )}

      {awards.length > 0 && (
        <section className="panel overflow-hidden">
          <h2 className="px-4 pt-4 pb-2 font-semibold text-white flex items-center gap-2"><Award size={17} className="text-violeta" />Premiações da edição</h2>
          {awards.map((w) => (
            <div key={w.label} className="flex items-center gap-3 px-4 py-2.5 border-t border-line/50">
              <Initials name={w.name} size={36} photo={acervo.byKey.get(norm(acervo.canon(w.name)))?.selecao?.photo} />
              <div className="flex-1 min-w-0"><PlayerName name={w.name} acervo={acervo} className="text-white font-semibold" /><p className="text-xs text-prata/60">{w.label}{w.detail ? ` · ${w.detail}` : ''}</p></div>
            </div>
          ))}
        </section>
      )}
      {a.champion_squad && <p className="text-sm text-prata/75"><span className="text-prata/50">Elenco campeão:</span> {a.champion_squad}</p>}
      {!a.champion_squad && e.champion_name && (() => {
        const champs = acervo.list.filter((r) => r.eds.get(e.id)?.champion).sort((x, y) => (y.eds.get(e.id).G + y.eds.get(e.id).A) - (x.eds.get(e.id).G + x.eds.get(e.id).A))
        return champs.length > 0 && (
          <p className="text-sm text-prata/75"><span className="text-prata/50">Campeões com gol ou assistência registrados:</span> {champs.map((r, i) => <span key={r.key}>{i > 0 && ', '}<PlayerName name={r.name} acervo={acervo} className="text-white" /></span>)}</p>
        )
      })()}

      {a.groups?.map((g) => (
        <section key={g.name} className="panel overflow-hidden">
          <h2 className="px-4 pt-4 pb-1 font-semibold text-white">{a.groups.length > 1 ? g.name : 'Classificação · 1ª fase'}</h2>
          <div className="overflow-x-auto no-scrollbar">
            <table className="w-full text-sm tabular-nums">
              <thead><tr className="text-[11px] text-prata/50"><th className="text-left font-normal pl-4 py-2 w-6">#</th><th className="text-left font-normal">Equipe</th>{g.cols.map((c) => <th key={c} className={`font-normal px-1.5 ${c === 'P' ? 'text-white' : ''}`}>{c === 'P' ? 'Pts' : c}</th>)}</tr></thead>
              <tbody>
                {g.rows.map((r, i) => (
                  <tr key={r.team} className="border-t border-line/50">
                    <td className="pl-4 py-2.5 text-prata/60">{i + 1}</td>
                    <td className="text-white font-semibold whitespace-nowrap pr-2">{r.team}</td>
                    {g.cols.map((c) => <td key={c} className={`text-center px-1.5 ${c === 'P' ? 'text-white font-bold' : 'text-prata/80'}`}>{c === 'SG' && r[c] > 0 ? `+${r[c]}` : r[c]}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}

      {a.knockout?.length > 0 && (
        <section className="panel overflow-hidden">
          <h2 className="px-4 pt-4 pb-1 font-semibold text-white">Mata-mata</h2>
          {a.knockout.map((k) => (
            <div key={k.label} className="px-4 py-3 border-t border-line/50">
              <p className="text-[11px] uppercase tracking-widest text-prata/55 mb-1 text-center">{k.label}</p>
              <div className="flex items-center gap-3"><span className="flex-1 text-right text-white font-semibold">{k.home}</span><span className="font-display font-black text-xl text-white">{k.score.replace(' × ', '×')}</span><span className="flex-1 text-white font-semibold">{k.away}</span></div>
            </div>
          ))}
          {a.final_note && !a.final && <p className="px-4 py-3 border-t border-line/50 text-xs text-prata/60">{a.final_note}</p>}
        </section>
      )}

      <ListBlock title="Artilharia" rows={a.scorers?.length > 1 ? a.scorers : null} unit={(v) => (v === 1 ? 'gol' : 'gols')} acervo={acervo} />
      {a.partial_note && <p className="text-xs text-prata/55 -mt-2">{a.partial_note}</p>}
      <ListBlock title="Assistências" rows={a.assists} unit={(v) => (v === 1 ? 'assist.' : 'assist.')} acervo={acervo} />

      {a.teams?.length > 0 && (
        <section className="panel p-4">
          <h2 className="font-semibold text-white flex items-center gap-2 mb-2"><Users size={17} className="text-violeta" />Equipes</h2>
          <p className="text-sm text-prata/80">{a.teams.join(', ')}</p>
        </section>
      )}

      {a.photos?.length > 0 && (
        <section className="panel p-4">
          <h2 className="font-semibold text-white flex items-center gap-2 mb-3"><Images size={17} className="text-violeta" />Fotos da edição</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {[{ url: e.cover_url, caption: 'Campeão' }, ...a.photos].filter((p) => p.url).map((p) => (
              <a key={p.url} href={p.url} target="_blank" rel="noreferrer" className="relative block rounded-xl overflow-hidden">
                <img src={p.url} alt={p.caption} className="w-full aspect-square object-cover" loading="lazy" />
                <span className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 to-transparent text-[11px] text-white px-2 pt-4 pb-1.5">{p.caption}</span>
              </a>
            ))}
          </div>
        </section>
      )}
      {a.pending && <p className="text-sm text-prata/55">{a.pending}</p>}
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
      <Link to="/historico" className="text-sm text-prata/70">← Todas as edições</Link>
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

// Trajetória de um jogador no acervo (usada no perfil e na ficha do acervo).
export function Trajetoria({ rec }) {
  if (!rec) return <Empty>Nenhum registro deste nome no acervo das edições anteriores.</Empty>
  const tiles = [['Gols', rec.G], ['Assist.', rec.A], ['G + A', rec.GA], [rec.edKnown ? 'Participações' : 'Edições c/ registro', rec.edCount], ['Títulos', rec.T], ['MVPs', rec.mvp]]
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2">
        {tiles.map(([l, v]) => <div key={l} className="panel px-3 py-3 text-center"><div className="font-display font-black text-2xl text-white">{v}</div><div className="text-[11px] text-prata/60">{l}</div></div>)}
      </div>
      <Card className="overflow-hidden">
        {rec.history.map((h) => h.rest ? (
          <div key="rest" className="flex items-center gap-3 px-4 py-3 border-b border-line/50 last:border-0">
            <span className="w-12 h-12 rounded-lg bg-white/5 border border-white/10 grid place-items-center font-display font-black text-prata/70 shrink-0">{h.rest.eds.length > 2 && h.rest.eds[h.rest.eds.length - 1] - h.rest.eds[0] === h.rest.eds.length - 1 ? `${h.rest.eds[0]}–${h.rest.eds[h.rest.eds.length - 1]}` : h.rest.eds.join('·')}</span>
            <div className="flex-1 min-w-0">
              <p className="text-[11px] uppercase tracking-widest text-prata/55">Edições {listNums(h.rest.eds)}</p>
              <p className="text-white font-semibold">{h.G} {h.G === 1 ? 'gol' : 'gols'} sem divisão por edição</p>
              <p className="text-xs text-prata/60">Pelo total até a {h.rest.upTo}ª edição publicado na seleção histórica (jul/2025)</p>
            </div>
          </div>
        ) : (
          <Link key={h.e.id} to={h.e.is_current ? '/' : `/historico/${h.e.id}`} className="flex items-center gap-3 px-4 py-3 border-b border-line/50 last:border-0 hover:bg-white/[0.03]">
            {h.e.cover_url ? <img src={h.e.cover_url} alt="" className="w-12 h-12 rounded-lg object-cover shrink-0" /> : <img src="./logo.png" alt="" className="w-12 h-12 shrink-0" />}
            <div className="flex-1 min-w-0">
              <p className="text-[11px] uppercase tracking-widest text-prata/55">{periodOf(h.e)}{h.team ? ` · ${h.team}` : ''}</p>
              <p className="text-white font-semibold truncate">{edTitle(h.e)}</p>
              <p className="text-xs text-prata/70">{[h.G && `${h.G} ${h.G === 1 ? 'gol' : 'gols'}${h.partial ? ' (parcial do 1º dia)' : ''}`, h.A && `${h.A} assist.`, ...h.awards, h.champion && 'Campeão'].filter(Boolean).join(' · ') || 'Participação registrada'}</p>
            </div>
            {(h.champion || h.awards.length > 0) && <Trophy size={16} className={h.champion ? 'text-ouro2' : 'text-violeta'} />}
          </Link>
        ))}
      </Card>
      {rec.selecao && (
        <Card className="p-4 flex items-center gap-3">
          <img src={rec.selecao.photo} alt="" className="w-14 h-14 rounded-xl object-cover" />
          <div><p className="text-[11px] uppercase tracking-widest text-violeta font-bold">Seleção histórica · {rec.selecao.position}</p>
            <p className="text-white text-sm">{rec.selecao.votes} de {rec.selecao.total} votos ({rec.selecao.pct}%)</p>
            <p className="text-xs text-prata/60">{rec.selecao.lines.join(' · ')}</p></div>
        </Card>
      )}
      {rec.aka.size > 0 && <p className="text-xs text-prata/50">Também aparece como: {[...rec.aka].join(', ')}.</p>}
    </div>
  )
}

export function AcervoPlayer() {
  const { slug } = useParams()
  const acervo = useAcervo()
  const rec = acervo.bySlug.get(slug)
  if (!rec) return <Empty>Jogador não encontrado no acervo.</Empty>
  return (
    <div className="space-y-5">
      <Link to="/historico?aba=jogadores" className="text-sm text-prata/70">← Jogadores do acervo</Link>
      <section className="panel p-5 flex items-center gap-4">
        <Initials name={rec.name} size={88} photo={rec.selecao?.photo} />
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-widest text-violeta font-bold">Acervo da Supercopa</p>
          <h1 className="font-display font-black italic uppercase text-3xl text-white leading-none break-words">{rec.name}</h1>
          <p className="text-sm text-prata/70 mt-1">{edsLabel(rec)}</p>
        </div>
      </section>
      <Trajetoria rec={rec} />
    </div>
  )
}
