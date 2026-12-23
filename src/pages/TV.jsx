import { useEffect, useMemo, useRef } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CirclePlay, Play, Share2, Tv } from 'lucide-react'
import { useData, useEdition } from '../lib/store'
import { bracket, isDone, isLive, KNOCKOUT, matchOrder, PHASE_SHORT, scoreOf } from '../lib/compute'
import { dayKey, dayLabel, fmtDate, fmtTime, youtubeId } from '../lib/format'
import { edTitle } from '../lib/acervo'
import { Crest, Empty, PageTitle, SectionTitle, teamLabel, UnderTabs } from '../components/ui'
import { Select } from '../components/motion'
import { LiveStream } from './parts'

export const TIPOS = { melhores: 'Melhores momentos', gol: 'Gol', bastidor: 'Bastidores', video: 'Vídeo' }

// Só melhores momentos, gols e bastidores. O jogo completo fica no YouTube (link da partida) e aparece como botão.
export function useVideos() {
  const { data, current } = useData()
  const ed = useEdition()
  return useMemo(() => {
    const slots = new Map(bracket({ matches: ed.matches, table: ed.table, events: ed.events }).map((b) => [b.match.id, b]))
    const vaga = (s) => (s && !s.provisional ? s.teamId : null)
    const lados = (m) => { const b = slots.get(m.id); return [m.home_team_id || vaga(b?.home), m.away_team_id || vaga(b?.away)] }
    const nomeJogo = (m) => {
      const [h, a] = lados(m), H = teamLabel(ed.teamById.get(h)), A = teamLabel(ed.teamById.get(a))
      if (!H || !A) return `${PHASE_SHORT[m.phase]}${m.code ? ` ${m.code}` : ''}`
      if (!isDone(m) && !isLive(m)) return `${H} x ${A}`
      const [gh, ga] = scoreOf({ ...m, home_team_id: h, away_team_id: a }, ed.events); return `${H} ${gh} x ${ga} ${A}`
    }
    const monta = (x) => ({ ...x, yt: youtubeId(x.url || ''), curto: /\/shorts\//.test(x.url || '') })
    const out = []
    for (const v of data.media.filter((x) => TIPOS[x.kind])) {
      const m = ed.matches.find((x) => x.id === v.match_id), p = v.player_id ? ed.playerById.get(v.player_id) || data.players.find((x) => x.id === v.player_id) : null
      const n = v.edition_number ?? data.editions.find((e) => e.id === v.edition_id)?.number
      const time = p && ed.rosters.find((r) => r.player_id === p.id)?.team_id
      const auto = v.kind === 'gol' && p ? `Gol de ${p.name}` : m ? nomeJogo(m) : TIPOS[v.kind]
      const title = v.caption || auto
      out.push(monta({ id: v.id, url: v.url, kind: v.kind, title, sub: m && title !== nomeJogo(m) ? nomeJogo(m) : TIPOS[v.kind], match: m, player: p, teams: [...(m ? lados(m) : []), time].filter(Boolean), n, at: v.created_at || '' }))
    }
    const visto = new Set()
    const unicos = out.filter((x) => { const k = x.yt || x.url; if (visto.has(k)) return false; visto.add(k); return true })
    return { list: unicos.sort((a, b) => (b.n || 0) - (a.n || 0) || b.at.localeCompare(a.at)), nomeJogo, lados, ed }
  }, [data, ed, current])
}

const capa = (v) => (v.yt ? `https://i.ytimg.com/vi/${v.yt}/hqdefault.jpg` : null)
const fundo = (h, a) => ({ background: `linear-gradient(100deg, ${h?.color_primary || '#10265D'}cc 0%, #0b1030 42%, #0b1030 58%, ${a?.color_primary || '#10265D'}cc 100%)` })

function Capa({ v, ed, grande }) {
  const [h, a] = v.teams.map((t) => ed.teamById.get(t))
  return (
    <span className={`relative block w-full overflow-hidden bg-card ${v.curto ? 'aspect-[9/16]' : 'aspect-video'}`} style={capa(v) ? undefined : fundo(h, a)}>
      {capa(v) ? <img src={capa(v)} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
        : <span className="absolute inset-0 flex items-center justify-center gap-6">{[h, a].filter(Boolean).map((t) => <Crest key={t.id} team={t} size={grande ? 64 : 40} />)}</span>}
      <span className="absolute inset-0 grid place-items-center"><span className={`grid place-items-center rounded-full bg-midnight/75 text-white ${grande ? 'w-16 h-16' : 'w-11 h-11'}`}><Play size={grande ? 28 : 19} fill="currentColor" className="translate-x-px" /></span></span>
    </span>
  )
}

export function VideoCard({ v, ed, className = '' }) {
  const corpo = (
    <>
      <Capa v={v} ed={ed} />
      <span className="block px-3 py-2.5"><span className="text-white text-sm font-semibold leading-snug line-clamp-2">{v.title}</span><span className="block text-xs text-prata/60 mt-0.5 truncate">{v.sub}</span></span>
    </>
  )
  const cls = `block bg-card border border-line rounded-2xl overflow-hidden hover:border-violeta press ${className}`
  return v.yt ? <Link to={`/tv?v=${v.id}`} className={cls}>{corpo}</Link> : <a href={v.url} target="_blank" rel="noreferrer" className={cls}>{corpo}</a>
}

function Grade({ list, ed, title }) {
  if (!list.length) return null
  return <section><SectionTitle>{title}</SectionTitle><div className="grid grid-cols-2 lg:grid-cols-3 gap-3">{list.map((v) => <VideoCard key={v.id} v={v} ed={ed} />)}</div></section>
}

// Fileira que rola para o lado, usada na capa, na partida e na ficha do jogador
export function Fileira({ list, ed, title, to }) {
  if (!list.length) return null
  return (
    <section>
      <SectionTitle to={to}>{title}</SectionTitle>
      <div className="-mx-4 px-4 flex items-start gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory scroll-px-4">
        {[...list].sort((a, b) => a.curto - b.curto).map((v) => <VideoCard key={v.id} v={v} ed={ed} className={`snap-start shrink-0 ${v.curto ? 'w-36' : 'w-60'}`} />)}
      </div>
    </section>
  )
}

export function Oferecimento() {
  const { data, current } = useData()
  const s = data.sponsors.filter((x) => x.active && ['ultimate', 'master'].includes(x.tier) && (!x.edition_id || x.edition_id === current?.id)).sort((a, b) => b.tier.localeCompare(a.tier) || a.sort - b.sort)
  if (!s.length) return null
  return (
    <div className="flex items-center gap-3 flex-wrap text-sm text-prata/80">Oferecimento
      {s.map((x) => { const i = x.logo_url ? <img src={x.logo_url} alt={x.name} className="h-8 w-auto max-w-[150px] object-contain" /> : <span className="text-white font-semibold">{x.name}</span>; const c = 'bg-white/[0.06] border border-line rounded-xl px-3 py-2'; return x.link_url ? <a key={x.id} href={x.link_url} target="_blank" rel="noreferrer" className={c}>{i}</a> : <span key={x.id} className={c}>{i}</span> })}
    </div>
  )
}

function Tocador({ v, ed }) {
  const ref = useRef(null)
  useEffect(() => { ref.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }) }, [v.id])
  const manda = () => { const url = window.location.href; if (navigator.share) navigator.share({ title: v.title, url }).catch(() => {}); else navigator.clipboard?.writeText(url) }
  return (
    <section ref={ref} className="scroll-mt-20 bg-card border border-line rounded-2xl overflow-hidden">
      <iframe key={v.id} className={v.curto ? 'block mx-auto h-[70vh] aspect-[9/16] max-w-full' : 'block w-full aspect-video'} src={`https://www.youtube.com/embed/${v.yt}?autoplay=1&playsinline=1&rel=0`} title={v.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
      <div className="p-4 space-y-3">
        <div><h2 className="text-white font-semibold text-lg leading-snug">{v.title}</h2><p className="text-sm text-prata/60">{v.sub}</p></div>
        <div className="flex flex-wrap gap-2">
          <button onClick={manda} className="btn-ghost"><Share2 size={16} />Compartilhar</button>
          {v.match?.youtube_url && <a href={v.match.youtube_url} target="_blank" rel="noreferrer" className="btn-ghost"><CirclePlay size={16} className="text-red-500" />Jogo completo</a>}
          {v.match && <Link to={`/partida/${v.match.id}`} className="btn-ghost">Ver a partida</Link>}
          {v.player && <Link to={`/jogador/${v.player.id}`} className="btn-ghost">Ficha do jogador</Link>}
        </div>
      </div>
    </section>
  )
}

function JogoSemVideo({ m, ed, lados }) {
  const [h, a] = lados(m).map((t) => ed.teamById.get(t)); const fim = isDone(m)
  const placar = fim || isLive(m) ? scoreOf({ ...m, home_team_id: h?.id, away_team_id: a?.id }, ed.events).join(' x ') : fmtTime(m.scheduled_at)
  const etiqueta = isLive(m) ? 'Ao vivo' : fim ? 'Em breve' : KNOCKOUT.includes(m.phase) ? PHASE_SHORT[m.phase] : `Rodada ${m.round}`
  const lado = (t) => <span className="flex-1 min-w-0 grid place-items-center">{t && <Crest team={t} size={38} />}</span>
  return (
    <Link to={`/partida/${m.id}`} className="press block rounded-2xl overflow-hidden border border-line hover:border-violeta">
      <span className="aspect-video flex items-center px-1.5" style={fundo(h, a)}>
        {(h || a) && lado(h)}
        <span className="text-center shrink-0 px-1 max-w-full mx-auto">
          <span className="block text-[11px] text-prata/80">{etiqueta}</span>
          <span className="block font-display font-black text-lg text-white tabular-nums leading-tight">{placar}</span>
          {!(h && a) && <span className="block text-[11px] text-prata/80 leading-snug mt-0.5">{h ? teamLabel(h) : m.home_label || 'A definir'}<br />x {a ? teamLabel(a) : m.away_label || 'a definir'}</span>}
        </span>
        {(h || a) && lado(a)}
      </span>
    </Link>
  )
}

export default function TV() {
  const { data, settings, current } = useData()
  const { list, ed, lados } = useVideos()
  const [q, setQ] = useSearchParams()
  const tipo = q.get('tipo') || 'tudo', time = q.get('time') || '', n = q.get('edicao') ? Number(q.get('edicao')) : null
  const set = (k, v) => { const p = new URLSearchParams(q); if (v) p.set(k, v); else p.delete(k); if (k !== 'v') p.delete('v'); setQ(p, { replace: k !== 'v' }) }
  const v = list.find((x) => x.id === q.get('v') && x.yt)
  const numeros = [...new Set(list.map((x) => x.n).filter(Boolean))].sort((a, b) => b - a)
  const vis = list.filter((x) => (tipo === 'tudo' || x.kind === tipo) && (!time || x.teams.includes(time)) && (!n || x.n === n))
  const curtos = vis.filter((x) => x.curto), largos = vis.filter((x) => !x.curto)
  const comVideo = new Set(list.filter((x) => x.kind === 'melhores' && x.match).map((x) => x.match.id))
  const falta = [...ed.matches].sort(matchOrder).filter((m) => !comVideo.has(m.id) && (!time || lados(m).includes(time)))
  const dias = [...new Set(falta.map((m) => dayKey(m.scheduled_at)))]
  const tipos = ['melhores', 'gol', 'bastidor', 'video'].filter((t) => list.some((x) => x.kind === t))
  const rotulo = { melhores: 'Melhores momentos', gol: 'Gols', bastidor: 'Bastidores', video: 'Mais vídeos' }
  const nomeEd = (x) => { const e = data.editions.find((y) => y.number === x); return e ? edTitle(e) : `${x}ª edição` }
  const canal = settings.social?.youtube

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <PageTitle sub="Os gols e os melhores momentos de cada jogo.">Supercopa TV</PageTitle>
        <Oferecimento />
      </div>
      <LiveStream />
      {v && <Tocador v={v} ed={ed} />}

      {list.length > 0 && (
        <div className="space-y-3">
          <UnderTabs value={tipo} onChange={(t) => set('tipo', t === 'tudo' ? '' : t)} tabs={[{ value: 'tudo', label: 'Tudo' }, ...tipos.map((t) => ({ value: t, label: rotulo[t] }))]} />
          <div className="grid grid-cols-2 gap-2 max-w-lg">
            <Select label="Time" value={time} onChange={(x) => set('time', x)} options={[{ value: '', label: 'Todos os times' }, ...ed.teams.map((t) => ({ value: t.id, label: teamLabel(t) }))]} />
            {numeros.length > 1 && <Select label="Edição" value={n ? String(n) : ''} onChange={(x) => set('edicao', x)} options={[{ value: '', label: 'Todas as edições' }, ...numeros.map((x) => ({ value: String(x), label: nomeEd(x) }))]} />}
          </div>
        </div>
      )}
      <Grade list={largos.filter((x) => x.kind === 'melhores')} ed={ed} title="Melhores momentos" />
      <Fileira list={curtos} ed={ed} title="Cortes" />
      <Grade list={largos.filter((x) => x.kind !== 'melhores')} ed={ed} title="Mais vídeos" />
      {list.length > 0 && !vis.length && <Empty>Nenhum vídeo com esse filtro ainda.</Empty>}

      {falta.length > 0 && (tipo === 'tudo' || tipo === 'melhores') && (!n || n === current?.number) && (
        <section className="space-y-5">
          <div>
            <h2 className="font-display font-black italic uppercase text-xl text-white leading-none">Vem aí</h2>
            <p className="text-sm text-prata/70 mt-1.5">Os melhores momentos de cada jogo entram aqui depois de editados.</p>
          </div>
          {dias.map((d) => (
            <div key={d}>
              <p className="text-sm text-prata/80 mb-2 first-letter:uppercase">{dayLabel(d)}</p>
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">{falta.filter((m) => dayKey(m.scheduled_at) === d).map((m) => <JogoSemVideo key={m.id} m={m} ed={ed} lados={lados} />)}</div>
            </div>
          ))}
        </section>
      )}
      {canal && <a href={canal} target="_blank" rel="noreferrer" className="press flex items-center gap-3 bg-card border border-line rounded-2xl p-4 hover:border-violeta"><CirclePlay size={26} className="text-red-500 shrink-0" /><span className="min-w-0"><span className="block text-white font-semibold">Jogos completos no YouTube</span><span className="block text-sm text-prata/70">Abrir o canal da Supercopa</span></span></a>}
    </div>
  )
}

// Chamada na página inicial
export function TVStrip() {
  const { list, ed } = useVideos()
  if (list.length) return <Fileira list={list.slice(0, 8)} ed={ed} title="Supercopa TV" to="/tv" />
  return (
    <Link to="/tv" className="press flex items-center gap-4 bg-card border border-line rounded-2xl p-4 hover:border-violeta">
      <span className="w-12 h-12 rounded-xl bg-eletrico grid place-items-center text-white shrink-0"><Tv size={24} /></span>
      <span className="min-w-0"><span className="block text-white font-semibold">Supercopa TV</span><span className="block text-sm text-prata/70">Os gols e os melhores momentos, a partir de {ed.edition?.starts_at ? fmtDate(ed.edition.starts_at, { day: 'numeric', month: 'long' }) : 'janeiro'}</span></span>
    </Link>
  )
}
