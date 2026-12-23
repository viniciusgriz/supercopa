import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useData, useEdition, useServerNow } from '../lib/store'
import { bracket, clockText, elapsedSeconds, isDone, isLive, matchOrder, PHASE_LABEL, scoreOf } from '../lib/compute'
import { fmtTime } from '../lib/format'
import { Avatar, Crest } from '../components/ui'
import { Bump } from '../components/motion'

// Placar para pôr por cima do vídeo da transmissão (OBS no computador ou PRISM no celular).
// #/placar              tela cheia 16:9, fundo transparente: placar no alto, gol e "a seguir" embaixo, patrocinador no canto
// #/placar?modo=faixa   só a faixa do placar, ocupando a largura toda (para o quadrinho de página da web do celular)
// &fundo=verde          fundo verde, para recorte por cor, se o aplicativo não aceitar transparência
const GOL_MS = 9000
const FIM_MS = 6 * 60000

function useOverlayBody(fundo) {
  useEffect(() => {
    const h = document.documentElement
    h.classList.add('overlay')
    if (fundo === 'verde') document.body.style.setProperty('background', '#00b140', 'important')
    return () => { h.classList.remove('overlay'); document.body.style.removeProperty('background') }
  }, [fundo])
}

function useWidth() {
  const [w, setW] = useState(() => window.innerWidth)
  useEffect(() => { const f = () => setW(window.innerWidth); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f) }, [])
  return w
}

// Encolhe o conteúdo até caber na largura da janela (o relógio cresce nos acréscimos)
function Cabe({ w, children }) {
  const ref = useRef(null)
  const [k, setK] = useState(1)
  useLayoutEffect(() => { const el = ref.current; if (el?.offsetWidth) { const n = Math.min(1, (w * 0.97) / el.offsetWidth); if (Math.abs(n - k) > 0.004) setK(n) } })
  return <div className="fixed left-0 top-0 pt-1" style={{ width: w }}><div ref={ref} className="inline-block whitespace-nowrap" style={{ transform: `translateX(${(w * (1 - 0.97)) / 2}px) scale(${k})`, transformOrigin: '0 0' }}>{children}</div></div>
}

const periodo = (m) => (m.status === 'intervalo' ? 'INT' : isDone(m) ? 'FIM' : m.period === 2 ? '2º T' : m.period > 2 ? 'PRO' : '1º T')

function Relogio({ m, now }) {
  if (isDone(m)) return <span>FIM</span>
  if (m.status === 'intervalo') return <span>INTERVALO</span>
  const sec = elapsedSeconds(m, now), half = (m.half_minutes || 10) * 60
  return <><span className="opacity-70 mr-[.5em]">{periodo(m)}</span><span className="tabular-nums">{sec > half ? `${clockText(half)} +${Math.ceil((sec - half) / 60)}` : clockText(sec)}</span></>
}

// u = tamanho da letra base, em px; tudo no placar é proporcional a ela
function Faixa({ m, home, away, gh, ga, now, u }) {
  const lado = (t, right) => (
    <div className={`flex items-center h-full ${right ? 'flex-row-reverse' : ''}`}>
      <span className="h-full" style={{ width: '.32em', background: t?.color_primary || '#7867E8' }} />
      <span className="mx-[.45em] shrink-0 grid place-items-center [&_img]:max-w-none" style={{ width: '1.55em' }}><Crest team={t} size={Math.round(u * 1.5)} /></span>
      <span className="font-display font-extrabold text-white tracking-tight" style={{ minWidth: '2.1em', textAlign: right ? 'right' : 'left' }}>{t?.short_name || '—'}</span>
    </div>
  )
  return (
    <div className="inline-flex items-stretch overflow-hidden whitespace-nowrap" style={{ fontSize: u, height: '2.3em', borderRadius: '.35em', background: '#070B24', boxShadow: '0 .25em .9em rgba(0,0,0,.45)' }}>
      {lado(home)}
      <div className="flex items-center font-display font-black text-white" style={{ background: '#4238D1', padding: '0 .6em', margin: '0 .55em', gap: '.5em', fontSize: '1.15em' }}>
        <Bump value={gh} /><span className="opacity-50" style={{ fontSize: '.8em' }}>-</span><Bump value={ga} />
      </div>
      {lado(away, true)}
      <div className="flex items-center font-display font-bold text-[#0a0f2e]" style={{ background: '#C5CEDD', padding: '0 .7em', fontSize: '.86em' }}><Relogio m={m} now={now} /></div>
    </div>
  )
}

function Gol({ ev, ed, u }) {
  const p = ed.playerById.get(ev.player_id), as = ed.playerById.get(ev.assist_player_id), t = ed.teamById.get(ev.team_id)
  return (
    <div className="overlay-in inline-flex items-stretch overflow-hidden" style={{ fontSize: u, borderRadius: '.4em', background: '#070B24', boxShadow: '0 .3em 1.2em rgba(0,0,0,.5)' }}>
      <div className="flex items-center justify-center" style={{ background: t?.color_primary || '#4238D1', padding: '.6em .8em' }}><Crest team={t} size={Math.round(u * 2.6)} /></div>
      {p && <div className="self-center" style={{ marginLeft: '.8em' }}><Avatar player={p} size={Math.round(u * 3)} /></div>}
      <div className="self-center leading-tight" style={{ padding: '.6em 1.4em .6em .8em' }}>
        <div className="font-display font-black italic uppercase" style={{ fontSize: '.95em', color: '#A99CFF' }}>{ev.type === 'gol_contra' ? 'Gol contra' : 'Gol'}</div>
        <div className="font-display font-black uppercase text-white" style={{ fontSize: '1.55em' }}>{p?.name || t?.name}</div>
        {as && <div className="text-white/75" style={{ fontSize: '.85em' }}>Assistência: {as.name}</div>}
      </div>
    </div>
  )
}

function ASeguir({ m, home, away, u }) {
  const nome = (t, l) => (t ? t.name : l || 'A definir')
  return (
    <div className="overlay-in inline-flex items-center whitespace-nowrap [&_img]:max-w-none [&>*]:shrink-0" style={{ fontSize: u, gap: '.9em', padding: '.7em 1.2em', borderRadius: '.4em', background: '#070B24', boxShadow: '0 .3em 1.2em rgba(0,0,0,.5)' }}>
      <div className="leading-tight"><div className="font-display font-black italic" style={{ color: '#A99CFF', fontSize: '.95em' }}>A seguir</div><div className="text-white font-display font-extrabold tabular-nums" style={{ fontSize: '1.3em' }}>{fmtTime(m.scheduled_at)}</div></div>
      <Crest team={home} size={Math.round(u * 2.4)} /><span className="text-white font-display font-extrabold">{nome(home, m.home_label)}</span>
      <span className="text-white/50">x</span>
      <span className="text-white font-display font-extrabold">{nome(away, m.away_label)}</span><Crest team={away} size={Math.round(u * 2.4)} />
    </div>
  )
}

export default function Placar() {
  const [q] = useSearchParams()
  const faixa = q.get('modo') === 'faixa'
  useOverlayBody(q.get('fundo'))
  const { data } = useData()
  const ed = useEdition()
  const now = useServerNow(true)
  const w = useWidth()
  const ordered = useMemo(() => [...ed.matches].sort(matchOrder), [ed.matches])
  const live = ordered.find(isLive)
  const recent = !live && [...ordered].filter((m) => isDone(m) && m.updated_at && now - Date.parse(m.updated_at) < FIM_MS).sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at))[0]
  const m = live || recent || null
  const next = ordered.find((x) => !isDone(x) && !isLive(x) && x.status !== 'adiado')
  const slots = useMemo(() => new Map(bracket({ matches: ed.matches, table: ed.table, events: ed.events }).map((b) => [b.match.id, b])), [ed])
  const times = (x) => (x ? [ed.teamById.get(x.home_team_id || slots.get(x.id)?.home.teamId), ed.teamById.get(x.away_team_id || slots.get(x.id)?.away.teamId)] : [])
  const [home, away] = times(m), [nh, na] = times(next)
  const [gh, ga] = m ? scoreOf({ ...m, home_team_id: home?.id, away_team_id: away?.id }, ed.events) : [0, 0]
  const gol = m && [...ed.events].filter((e) => e.match_id === m.id && (e.type === 'gol' || e.type === 'gol_contra') && now - Date.parse(e.created_at) < GOL_MS && now - Date.parse(e.created_at) > -3000).sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))[0]
  const patro = data.sponsors.filter((s) => s.active && s.logo_url && (!s.edition_id || s.edition_id === ed.edition?.id)).sort((a, b) => a.sort - b.sort)
  const s = patro.length ? patro[Math.floor(now / 10000) % patro.length] : null

  if (faixa) {
    const u = w / 18
    return <Cabe w={w}>{m ? <Faixa m={m} home={home} away={away} gh={gh} ga={ga} now={now} u={u} /> : next ? <ASeguir m={next} home={nh} away={na} u={u * 0.6} /> : null}</Cabe>
  }
  const u = w / 58
  return (
    <div className="fixed inset-0 overflow-hidden">
      {m && (
        <div className="absolute" style={{ left: u * 2, top: u * 1.8 }}>
          <Faixa m={m} home={home} away={away} gh={gh} ga={ga} now={now} u={u} />
          <div className="font-display font-bold text-white" style={{ fontSize: u * 0.72, marginTop: u * 0.35, textShadow: '0 1px 4px rgba(0,0,0,.8)' }}>
            {PHASE_LABEL[m.phase]}{m.round ? `, rodada ${m.round}` : ''}{m.pen_home != null && m.pen_away != null ? `, pênaltis ${m.pen_home} x ${m.pen_away}` : ''}
          </div>
        </div>
      )}
      <img src="./logo.png" alt="" className="absolute" style={{ right: u * 2, top: u * 1.5, height: u * 3.4, opacity: 0.95 }} />
      <div className="absolute" style={{ left: u * 2, bottom: u * 2 }}>
        {gol ? <Gol key={gol.id} ev={gol} ed={ed} u={u} /> : !live && next ? <ASeguir key={next.id} m={next} home={nh} away={na} u={u} /> : null}
      </div>
      {s && <div key={s.id} className="overlay-in absolute grid place-items-center" style={{ right: u * 2, bottom: u * 2, background: 'rgba(255,255,255,.94)', borderRadius: u * 0.4, padding: `${u * 0.5}px ${u * 0.9}px` }}><img src={s.logo_url} alt={s.name} style={{ height: u * 2.6, maxWidth: u * 9, objectFit: 'contain' }} /></div>}
    </div>
  )
}
