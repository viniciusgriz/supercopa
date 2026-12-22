import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowDown, ArrowLeft, ArrowUp, Pause, Play, RotateCcw, Square, Timer, Undo2, Wand2 } from 'lucide-react'
import { useData, useEdition, useServerNow } from '../lib/store'
import { bracket, bracketUpdates, clockText, elapsedSeconds, eventMinute, isDone, isLive, KNOCKOUT, PHASE_LABEL, scoreOf, standings } from '../lib/compute'
import { DEFAULT_FORMATION, EV, FORMATIONS, formationSlots, matchLive, NOTA_CAMPOS, NOTA_PADRAO, notaConfig, SLOT_ROLE_LABEL } from '../lib/live'
import { fromLocalInput, toLocalInput } from '../lib/format'
import { Avatar, Card, Crest } from '../components/ui'
import { NotaBadge } from '../components/LiveLineup'
import { useApi } from './api'
import { Confirm, Field, Sheet, useToast } from './kit'

// Botões do painel rápido: toque no lance, depois no rosto de quem fez.
const ACTIONS = [
  ['chute_gol', 'No gol'], ['chute_fora', 'Pra fora'], ['drible', 'Drible'],
  ['desarme', 'Desarme'], ['defesa', 'Defesa'], ['sub', 'Troca'],
  ['amarelo', 'Amarelo'], ['vermelho', 'Vermelho'], ['gol_contra', 'Gol contra'],
  ['penalti_defendido', 'Pênalti defendido'], ['penalti_perdido', 'Pênalti perdido'], ['erro_gol', 'Erro → gol']
]
const ASK = {
  gol: 'Quem fez o gol?', chute_gol: 'Quem finalizou no gol?', chute_fora: 'Quem finalizou pra fora?', drible: 'Quem driblou?',
  desarme: 'Quem desarmou?', defesa: 'Qual goleiro defendeu?', sub: 'Quem sai?', amarelo: 'Quem levou amarelo?', vermelho: 'Quem levou vermelho?',
  gol_contra: 'Quem fez o gol contra?', penalti_defendido: 'Qual goleiro defendeu o pênalti?', penalti_perdido: 'Quem perdeu o pênalti?', erro_gol: 'Quem errou e virou gol?'
}

export default function LiveControl() {
  const { id } = useParams()
  const { data, settings } = useData()
  const m0 = data.matches.find((x) => x.id === id)
  const ed = useEdition(m0?.edition_id)
  const api = useApi()
  const toast = useToast()
  const now = useServerNow(true)
  const [busy, setBusy] = useState(false)
  const [sheet, setSheet] = useState(null) // {kind:'lance', type, sec, period} | {kind:'relogio'} | {kind:'editar', ev}
  const [ask, setAsk] = useState(null)
  const [tab, setTab] = useState('lances')

  const b = useMemo(() => (m0 ? bracket({ matches: ed.matches, table: ed.table, events: ed.events }).find((x) => x.match.id === m0.id) : null), [m0, ed])
  if (!m0) return <p className="text-prata">Partida não encontrada.</p>
  const homeId = m0.home_team_id || b?.home.teamId, awayId = m0.away_team_id || b?.away.teamId
  const m = { ...m0, home_team_id: homeId, away_team_id: awayId }
  const home = ed.teamById.get(homeId), away = ed.teamById.get(awayId)
  const [gh, ga] = scoreOf(m, ed.events)
  const sec = elapsedSeconds(m0, now)
  const matchEvents = ed.events.filter((e) => e.match_id === id)
  const evs = [...matchEvents].sort((a, c) => c.period - a.period || c.second - a.second || String(c.created_at).localeCompare(String(a.created_at)))
  const last = [...matchEvents].sort((a, c) => String(c.created_at || '').localeCompare(String(a.created_at || '')))[0]
  const ko = KNOCKOUT.includes(m0.phase)
  const nota = notaConfig(settings)
  const live = matchLive(m, ed.matchPlayers, ed.events, nota)

  const run = async (fn, okMsg) => {
    if (busy) return
    setBusy(true)
    try {
      const r = await fn()
      if (r?.error) toast('Erro: ' + r.error.message, 'erro')
      else if (okMsg) toast(okMsg)
    } catch (e) { toast('Erro: ' + e.message, 'erro') }
    setBusy(false)
  }
  const patch = (p) => api.update('matches', { id }, p)

  // ---- cronômetro ----
  const teamsFixed = () => {
    const p = {}
    if (!m0.home_team_id && homeId) p.home_team_id = homeId
    if (!m0.away_team_id && awayId) p.away_team_id = awayId
    return p
  }
  const start = () => run(() => patch({ ...teamsFixed(), status: 'ao_vivo', period: 1, elapsed_before: 0, clock_running: true, period_started_at: api.serverIso() }), 'Partida iniciada')
  const pause = () => run(() => patch({ clock_running: false, elapsed_before: sec, period_started_at: null }), 'Cronômetro pausado')
  const resume = () => run(() => patch({ clock_running: true, period_started_at: api.serverIso() }), 'Cronômetro retomado')
  const halftime = () => run(() => patch({ status: 'intervalo', clock_running: false, elapsed_before: sec, period_started_at: null }), 'Intervalo')
  const second = () => run(() => patch({ status: 'ao_vivo', period: 2, elapsed_before: 0, clock_running: true, period_started_at: api.serverIso() }), '2º tempo iniciado')
  const reopen = () => run(() => patch({ status: 'ao_vivo', clock_running: false, period_started_at: null, winner_team_id: null }), 'Partida reaberta')
  const unstart = () => run(async () => {
    for (const e of matchEvents) { const r = await api.remove('events', { id: e.id }); if (r.error) return r }
    return patch({ status: 'agendado', period: 1, clock_running: false, period_started_at: null, elapsed_before: 0, winner_team_id: null, motm_player_id: null })
  }, 'Partida voltou para "não iniciada"')

  const finish = async () => {
    if (ko && gh === ga && (m0.pen_home == null || m0.pen_away == null || m0.pen_home === m0.pen_away)) {
      setTab('jogo')
      return toast('Empate no mata-mata: registre a disputa de pênaltis antes de encerrar.', 'erro')
    }
    let winner = null
    if (gh !== ga) winner = gh > ga ? homeId : awayId
    else if (ko) winner = m0.pen_home > m0.pen_away ? homeId : awayId
    await run(async () => {
      const r = await patch({ ...teamsFixed(), status: 'encerrado', clock_running: false, elapsed_before: sec, period_started_at: null, winner_team_id: winner })
      if (r.error) return r
      // chaveamento automático
      const matches = ed.matches.map((x) => (x.id === id ? { ...x, ...teamsFixed(), status: 'encerrado', winner_team_id: winner } : x))
      const table = standings({ teams: ed.teams, matches, events: ed.events, tiebreakers: ed.edition.tiebreakers, includeLive: false })
      for (const u of bracketUpdates({ matches, table, events: ed.events })) await api.update('matches', { id: u.id }, u.patch)
      if (m0.phase === 'final' && winner) {
        await api.update('editions', { id: ed.edition.id }, { champion_team_id: winner, runner_up_team_id: winner === homeId ? awayId : homeId, status: 'encerrada' })
      }
      return {}
    }, 'Partida encerrada e tabela atualizada')
  }

  const open = (type) => setSheet({ kind: 'lance', type, sec, period: m0.status === 'intervalo' ? 1 : (m0.period || 1) })
  const undoLast = () => run(() => api.remove('events', { id: last.id }), 'Lance desfeito')

  return (
    <div className="space-y-4">
      <Link to="/admin" className="inline-flex items-center gap-1 text-sm text-prata/70"><ArrowLeft size={16} />Jogos</Link>
      <Card className="p-4">
        <p className="text-center text-xs text-prata/60">{PHASE_LABEL[m0.phase]}{m0.round ? ` · Rodada ${m0.round}` : ''} {m0.code && ko ? `· ${m0.code}` : ''}</p>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 mt-3">
          <div className="flex flex-col items-center gap-1 text-center"><Crest team={home} size={48} /><span className="text-white text-sm font-semibold leading-tight">{home?.name || m0.home_label}</span></div>
          <div className="text-center">
            <div className="font-display font-black text-5xl text-white tabular-nums">{gh}<span className="text-prata/40 mx-1.5">:</span>{ga}</div>
            {m0.pen_home != null && m0.pen_away != null && <p className="text-xs text-prata/70">Pênaltis {m0.pen_home} × {m0.pen_away}</p>}
          </div>
          <div className="flex flex-col items-center gap-1 text-center"><Crest team={away} size={48} /><span className="text-white text-sm font-semibold leading-tight">{away?.name || m0.away_label}</span></div>
        </div>
        <div className="mt-3 text-center">
          <span className={`font-display font-black text-3xl tabular-nums ${m0.clock_running ? 'text-red-400' : 'text-prata/70'}`}>{clockText(sec)}</span>
          <span className="block text-xs text-prata/60">{m0.status === 'agendado' ? 'Não iniciada' : m0.status === 'intervalo' ? 'Intervalo' : m0.status === 'encerrado' ? 'Encerrada' : `${m0.period}º tempo${m0.clock_running ? '' : ' · pausado'}`} · tempos de {m0.half_minutes} min</span>
        </div>

        <div className="grid grid-cols-2 gap-2 mt-4">
          {m0.status === 'agendado' && <button className="btn-primary col-span-2 py-3.5" disabled={busy || !homeId || !awayId} onClick={start}><Play size={18} />Iniciar partida</button>}
          {m0.status === 'ao_vivo' && (m0.clock_running
            ? <button className="btn-ghost" disabled={busy} onClick={pause}><Pause size={18} />Pausar</button>
            : <button className="btn-primary" disabled={busy} onClick={resume}><Play size={18} />Retomar</button>)}
          {m0.status === 'ao_vivo' && m0.period === 1 && <button className="btn-ghost" disabled={busy} onClick={() => setAsk({ text: 'Encerrar o 1º tempo?', yes: 'Fim do 1º tempo', fn: halftime })}>Fim do 1º tempo</button>}
          {m0.status === 'intervalo' && <button className="btn-primary col-span-2 py-3.5" disabled={busy} onClick={second}><Play size={18} />Iniciar 2º tempo</button>}
          {(m0.status === 'ao_vivo' && m0.period === 2) && <button className="btn-danger" disabled={busy} onClick={() => setAsk({ text: 'Encerrar a partida? A classificação e o mata-mata serão atualizados.', yes: 'Encerrar', fn: finish, danger: true })}><Square size={16} />Encerrar</button>}
          {m0.status === 'encerrado' && <button className="btn-ghost col-span-2" disabled={busy} onClick={() => setAsk({ text: 'Reabrir a partida para corrigir algo?', yes: 'Reabrir', fn: reopen })}><Undo2 size={16} />Reabrir partida</button>}
          {(isLive(m0)) && <button className="btn-ghost col-span-2" onClick={() => setSheet({ kind: 'relogio' })}><Timer size={16} />Corrigir cronômetro</button>}
          {isLive(m0) && sec < 600 && m0.period === 1 && (
            <button className="col-span-2 text-xs text-prata/60 py-1" onClick={() => setAsk({ text: `Voltar este jogo para "não iniciada"? ${matchEvents.length ? `Os ${matchEvents.length} lances lançados serão apagados.` : ''} Use se iniciou por engano ou para teste.`, yes: 'Voltar para não iniciada', danger: true, fn: unstart })}>
              <RotateCcw size={12} className="inline mr-1" />Iniciou por engano? Voltar para "não iniciada"
            </button>
          )}
        </div>
      </Card>

      {(isLive(m0) || isDone(m0)) && (
        <section className="space-y-2">
          <button className="w-full rounded-2xl py-4 font-display font-black italic uppercase text-xl bg-white text-midnight press flex items-center justify-center gap-2" onClick={() => open('gol')}>⚽ Gol</button>
          <div className="grid grid-cols-3 gap-2">
            {ACTIONS.map(([t, label]) => (
              <button key={t} onClick={() => open(t)} className="press rounded-2xl border border-line bg-card py-3 px-1 flex flex-col items-center gap-1 active:bg-violeta/25">
                <span className="text-xl leading-none">{EV[t].icon}</span>
                <span className="text-[12px] text-white leading-tight text-center">{label}</span>
              </button>
            ))}
          </div>
          {last && (
            <div className="flex items-center gap-2 rounded-2xl border border-line bg-midnight/60 pl-3 pr-1.5 py-1.5">
              <span className="text-lg">{EV[last.type]?.icon}</span>
              <span className="flex-1 min-w-0 text-sm text-white truncate"><span className="text-prata/60">Último: </span>{eventText(last, ed)} <span className="text-prata/50">{eventMinute(last, m0)}'</span></span>
              <button className="text-xs text-violeta px-2 py-2" onClick={() => setSheet({ kind: 'editar', ev: last })}>Corrigir</button>
              <button className="text-xs text-red-300 px-2 py-2" disabled={busy} onClick={undoLast}>Desfazer</button>
            </div>
          )}
        </section>
      )}

      <div className="flex gap-2 overflow-x-auto no-scrollbar">
        {[['lances', 'Lances'], ['escalacao', 'Escalação'], ['craque', 'Craque e notas'], ['nota', 'Pesos da nota'], ['jogo', 'Dados do jogo']].map(([v, l]) => (
          <button key={v} onClick={() => setTab(v)} className={`px-4 py-2 rounded-full text-sm whitespace-nowrap border ${tab === v ? 'bg-white text-midnight border-white font-semibold' : 'bg-ink border-line text-prata/80'}`}>{l}</button>
        ))}
      </div>

      {tab === 'lances' && (
        <Card className="divide-y divide-line/70">
          {evs.length === 0 && <p className="p-4 text-sm text-prata/60">Nenhum lance registrado.</p>}
          {evs.map((e) => {
            const t = ed.teamById.get(e.team_id)
            return (
              <div key={e.id} className="flex items-center gap-3 px-4 py-3">
                <span className="w-9 text-xs text-prata/70 tabular-nums">{eventMinute(e, m0)}'</span>
                <span>{EV[e.type]?.icon}</span>
                <div className="flex-1 min-w-0 text-sm">
                  <p className="text-white truncate">{eventText(e, ed)} <span className="text-prata/50">· {t?.short_name}</span></p>
                  <p className="text-xs text-prata/60">{EV[e.type]?.label}{e.note ? ` · ${e.note}` : ''}</p>
                </div>
                <button className="text-xs text-violeta px-2 py-1" onClick={() => setSheet({ kind: 'editar', ev: e })}>Editar</button>
                <button className="text-xs text-red-300 px-2 py-1" onClick={() => setAsk({ text: 'Desfazer este lance?', yes: 'Desfazer', danger: true, fn: () => run(() => api.remove('events', { id: e.id }), 'Lance desfeito') })}>Desfazer</button>
              </div>
            )
          })}
        </Card>
      )}

      {tab === 'escalacao' && <LineupBuilder m={m} ed={ed} live={live} homeId={homeId} awayId={awayId} />}
      {tab === 'craque' && <MotmEditor m={m0} ed={ed} live={live} homeId={homeId} awayId={awayId} />}
      {tab === 'nota' && <NotaEditor />}
      {tab === 'jogo' && <MatchDataEditor m={m0} ed={ed} ko={ko} homeId={homeId} awayId={awayId} />}

      {sheet?.kind === 'lance' && <ActionSheet key={sheet.type + sheet.sec} st={sheet} m={m} ed={ed} live={live} homeId={homeId} awayId={awayId} onClose={() => setSheet(null)} />}
      {sheet?.kind === 'editar' && <EditEventSheet m={m} ed={ed} ev={sheet.ev} onClose={() => setSheet(null)} />}
      {sheet?.kind === 'relogio' && <ClockSheet m={m0} sec={sec} onClose={() => setSheet(null)} />}
      <Confirm open={!!ask} text={ask?.text} yes={ask?.yes} danger={ask?.danger} onNo={() => setAsk(null)} onYes={() => { const f = ask.fn; setAsk(null); f() }} />
    </div>
  )
}

function eventText(e, ed) {
  const p = ed.playerById.get(e.player_id)?.name, a = ed.playerById.get(e.assist_player_id)?.name
  if (e.type === 'sub') return `entra ${a || '—'}, sai ${p || '—'}`
  if (e.type === 'gol') return `${p || '—'}${a ? ` (assist. ${a})` : ''}`
  if (e.type === 'gol_contra') return `${p || '—'} (contra)`
  return p || '—'
}

function rosterOf(ed, teamId, matchId) {
  const played = new Set(ed.matchPlayers.filter((mp) => mp.match_id === matchId && mp.team_id === teamId && mp.slot != null).map((mp) => mp.player_id))
  return ed.rosters.filter((r) => r.team_id === teamId)
    .map((r) => ({ r, p: ed.playerById.get(r.player_id), on: played.has(r.player_id) }))
    .filter((x) => x.p)
    .sort((a, b) => (b.on - a.on) || (b.r.is_gk - a.r.is_gk) || (a.r.number ?? 99) - (b.r.number ?? 99) || a.p.name.localeCompare(b.p.name))
}

// Em campo agora (pela escalação e trocas) e banco. Sem escalação montada, mostra o elenco inteiro.
function sideLists(ed, live, tid, matchId) {
  const roster = rosterOf(ed, tid, matchId)
  const T = live.teams[tid]
  if (!T?.hasLineup) return { field: roster, bench: [], noLineup: true }
  const byId = new Map(roster.map((x) => [x.p.id, x]))
  const onIds = [...T.field.entries()].sort((a, b) => a[0] - b[0]).map(([, pid]) => pid)
  const field = onIds.map((pid) => byId.get(pid) || { p: ed.playerById.get(pid), r: null }).filter((x) => x.p)
  const bench = roster.filter((x) => !onIds.includes(x.p.id))
  return { field, bench }
}

function FaceGrid({ list, onPick, disabled, ratings }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {list.map(({ p, r }) => (
        <button key={p.id} type="button" disabled={disabled} onClick={() => onPick(p)}
          className="press relative flex flex-col items-center gap-1 rounded-2xl border border-line bg-midnight/60 pt-2.5 pb-2 px-1 active:bg-violeta/25">
          <Avatar player={p} size={50} />
          {ratings?.get(p.id) && <span className="absolute top-1.5 right-1.5"><NotaBadge value={ratings.get(p.id).value} /></span>}
          <span className="text-[12px] text-white leading-tight text-center max-w-full truncate">{r?.number != null && <span className="text-prata/55">{r.number} </span>}{p.name}</span>
        </button>
      ))}
    </div>
  )
}

function ActionSheet({ st, m, ed, live, homeId, awayId, onClose }) {
  const api = useApi(); const toast = useToast()
  const [step, setStep] = useState('player')
  const [first, setFirst] = useState(null) // { p, tid }
  const [pen, setPen] = useState(false)
  const [busy, setBusy] = useState(false)
  const other = (tid) => (tid === homeId ? awayId : homeId)
  const minute = eventMinute({ second: st.sec, period: st.period }, m)
  const base = () => ({ match_id: m.id, edition_id: m.edition_id, period: st.period, second: st.sec })

  const insert = async (rows, msg) => {
    setBusy(true)
    for (const row of rows) {
      const { error } = await api.insert('events', { id: api.uuid(), created_at: api.serverIso(), ...base(), ...row })
      if (error) { setBusy(false); return toast('Erro: ' + error.message, 'erro') }
    }
    setBusy(false)
    toast(`${msg} · ${minute}'`)
    onClose()
  }

  const pickFirst = (p, tid) => {
    const t = st.type
    if (t === 'gol') { setFirst({ p, tid }); setStep('assist'); return }
    if (t === 'sub') { setFirst({ p, tid }); setStep('in'); return }
    if (t === 'penalti_defendido') { setFirst({ p, tid }); setStep('shooter'); return }
    if (t === 'gol_contra') return insert([{ type: 'gol_contra', team_id: other(tid), player_id: p.id }], `Gol contra de ${p.name}`)
    insert([{ type: t, team_id: tid, player_id: p.id }], `${EV[t].label} · ${p.name}`)
  }
  const saveGoal = (assist) => insert([{ type: 'gol', team_id: first.tid, player_id: first.p.id, assist_player_id: assist?.id || null, note: pen ? 'Pênalti' : null }], `Gol de ${first.p.name}${assist ? `, assist. ${assist.name}` : ''}`)
  const saveSub = (inP) => insert([{ type: 'sub', team_id: first.tid, player_id: first.p.id, assist_player_id: inP.id }], `Troca: entra ${inP.name}, sai ${first.p.name}`)
  const saveSave = (shooter) => insert([
    { type: 'penalti_defendido', team_id: first.tid, player_id: first.p.id },
    ...(shooter ? [{ type: 'penalti_perdido', team_id: other(first.tid), player_id: shooter.id }] : [])
  ], `Pênalti defendido por ${first.p.name}`)

  const title = step === 'assist' ? `Gol de ${first.p.name} · assistência?` : step === 'in' ? `Sai ${first.p.name} · quem entra?` : step === 'shooter' ? 'Quem bateu o pênalti?' : ASK[st.type]
  const teams = [homeId, awayId]

  return (
    <Sheet open onClose={onClose} title={`${EV[st.type].icon} ${title}`}>
      <p className="text-xs text-prata/60 -mt-2 mb-3">Marcado aos {minute}' · {st.period}º tempo</p>
      {step === 'player' && (
        <div className="space-y-4">
          {teams.map((tid) => {
            const L = sideLists(ed, live, tid, m.id)
            const team = ed.teamById.get(tid)
            return (
              <section key={tid}>
                <p className="flex items-center gap-2 text-sm text-white mb-2"><Crest team={team} size={20} />{team?.name}<span className="text-xs text-prata/50">{L.noLineup ? '· elenco (escalação não montada)' : '· em campo'}</span></p>
                <FaceGrid list={L.field} disabled={busy} ratings={live.ratings} onPick={(p) => pickFirst(p, tid)} />
              </section>
            )
          })}
        </div>
      )}
      {step === 'assist' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <button disabled={busy} onClick={() => saveGoal(null)} className="btn-primary py-3.5">Sem assistência</button>
            <button onClick={() => setPen((x) => !x)} className={`rounded-2xl border py-3 text-sm ${pen ? 'border-violeta bg-violeta/25 text-white' : 'border-line text-prata'}`}>{pen ? '✓ ' : ''}Foi de pênalti</button>
          </div>
          <FaceGrid list={sideLists(ed, live, first.tid, m.id).field.filter((x) => x.p.id !== first.p.id)} disabled={busy} ratings={live.ratings} onPick={saveGoal} />
          <button className="text-xs text-prata/60 w-full py-2" onClick={() => { setStep('player'); setFirst(null) }}>Voltar e escolher outro autor</button>
        </div>
      )}
      {step === 'in' && (() => {
        const L = sideLists(ed, live, first.tid, m.id)
        return (
          <div className="space-y-3">
            {L.noLineup ? <p className="text-sm text-prata/70">Monte a escalação deste time para o site saber quem está em campo. Por enquanto escolha no elenco:</p> : null}
            {(L.noLineup ? L.field.filter((x) => x.p.id !== first.p.id) : L.bench).length === 0 ? <p className="text-sm text-prata/70">Ninguém no banco.</p>
              : <FaceGrid list={L.noLineup ? L.field.filter((x) => x.p.id !== first.p.id) : L.bench} disabled={busy} ratings={live.ratings} onPick={saveSub} />}
            <button className="text-xs text-prata/60 w-full py-2" onClick={() => { setStep('player'); setFirst(null) }}>Voltar</button>
          </div>
        )
      })()}
      {step === 'shooter' && (
        <div className="space-y-3">
          <button disabled={busy} onClick={() => saveSave(null)} className="btn-ghost w-full py-3">Pular (não sei quem bateu)</button>
          <FaceGrid list={sideLists(ed, live, other(first.tid), m.id).field} disabled={busy} ratings={live.ratings} onPick={saveSave} />
        </div>
      )}
    </Sheet>
  )
}

function PlayerGrid({ list, onPick, selected, extra }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {extra}
      {list.map(({ p, r }) => (
        <button key={p.id} type="button" onClick={() => onPick(p.id)}
          className={`flex items-center gap-2 p-2 rounded-xl border text-left ${selected === p.id ? 'border-violeta bg-violeta/20' : 'border-line bg-midnight'}`}>
          <Avatar player={p} size={34} />
          <span className="text-sm text-white leading-tight min-w-0 truncate">{r?.number != null ? `${r.number} · ` : ''}{p.name}</span>
        </button>
      ))}
    </div>
  )
}

function EditEventSheet({ m, ed, ev, onClose }) {
  const api = useApi(); const toast = useToast()
  const [player, setPlayer] = useState(ev.player_id)
  const [assist, setAssist] = useState(ev.assist_player_id)
  const [period, setPeriod] = useState(ev.period)
  const [minute, setMinute] = useState(Math.floor(ev.second / 60) + 1)
  const other = (tid) => (tid === m.home_team_id ? m.away_team_id : m.home_team_id)
  const playerTeam = ev.type === 'gol_contra' ? other(ev.team_id) : ev.team_id
  const sub = ev.type === 'sub'
  const save = async () => {
    const { error } = await api.update('events', { id: ev.id }, { player_id: player, assist_player_id: ev.type === 'gol' || sub ? assist : null, period: Number(period), second: Math.max(0, (Number(minute) - 1) * 60) })
    if (error) return toast('Erro: ' + error.message, 'erro')
    toast('Lance corrigido'); onClose()
  }
  return (
    <Sheet open onClose={onClose} title={`Corrigir · ${EV[ev.type]?.label || 'lance'}`}>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          <Field label="Tempo"><select value={period} onChange={(e) => setPeriod(e.target.value)}><option value={1}>1º tempo</option><option value={2}>2º tempo</option></select></Field>
          <Field label="Minuto do tempo"><input type="number" min="1" value={minute} onChange={(e) => setMinute(e.target.value)} /></Field>
        </div>
        <div><p className="text-xs text-prata/70 mb-2">{sub ? 'Quem saiu' : 'Jogador'}</p><PlayerGrid list={rosterOf(ed, playerTeam, m.id)} selected={player} onPick={setPlayer} /></div>
        {sub && <div><p className="text-xs text-prata/70 mb-2">Quem entrou</p><PlayerGrid list={rosterOf(ed, ev.team_id, m.id).filter((x) => x.p.id !== player)} selected={assist} onPick={setAssist} /></div>}
        {ev.type === 'gol' && <div><p className="text-xs text-prata/70 mb-2">Assistência</p><PlayerGrid list={rosterOf(ed, ev.team_id, m.id).filter((x) => x.p.id !== player)} selected={assist} onPick={setAssist}
          extra={<button type="button" onClick={() => setAssist(null)} className={`p-2 rounded-xl border text-sm ${assist === null ? 'border-violeta bg-violeta/20 text-white' : 'border-line text-prata'}`}>Sem assistência</button>} /></div>}
        <button className="btn-primary w-full" onClick={save}>Salvar correção</button>
      </div>
    </Sheet>
  )
}

// Escalação inicial: formação + quem fica em cada posição. O resto do elenco vai para o banco.
function LineupBuilder({ m, ed, live, homeId, awayId }) {
  const api = useApi(); const toast = useToast()
  const [side, setSide] = useState(homeId)
  const [slotPick, setSlotPick] = useState(null)
  const T = live.teams[side]
  const formation = T?.formation || DEFAULT_FORMATION
  const roster = rosterOf(ed, side, m.id)
  const mps = ed.matchPlayers.filter((mp) => mp.match_id === m.id && mp.team_id === side)
  const bySlot = new Map(mps.filter((x) => x.slot != null).map((x) => [x.slot, x.player_id]))
  const slotOf = (pid) => [...bySlot.entries()].find(([, x]) => x === pid)?.[0]
  const fKey = side === homeId ? 'home_formation' : 'away_formation'
  const started = isLive(m) || isDone(m)

  const saveAll = async (map, f = formation) => {
    const slots = formationSlots(f)
    const rows = roster.map(({ p }) => {
      const slot = [...map.entries()].find(([, x]) => x === p.id)?.[0]
      const s = slots.find((x) => x.slot === slot)
      return { match_id: m.id, player_id: p.id, team_id: side, slot: s ? slot : null, role: s ? s.role : 'reserva', x: null, y: null }
    })
    const { error } = await api.upsert('match_players', rows)
    if (error) toast('Erro: ' + error.message, 'erro')
  }
  const assign = (slot, pid) => {
    const map = new Map(bySlot)
    const prevSlot = slotOf(pid), prevPid = map.get(slot)
    if (prevSlot != null) { if (prevPid) map.set(prevSlot, prevPid); else map.delete(prevSlot) }
    map.set(slot, pid)
    setSlotPick(null)
    saveAll(map)
  }
  const clearSlot = (slot) => { const map = new Map(bySlot); map.delete(slot); setSlotPick(null); saveAll(map) }
  const auto = () => {
    const map = new Map(bySlot)
    const used = new Set(map.values())
    const free = roster.filter((x) => !used.has(x.p.id))
    if (!map.has(0)) { const gk = free.find((x) => x.r.is_gk); if (gk) { map.set(0, gk.p.id); used.add(gk.p.id) } }
    const rest = free.filter((x) => !used.has(x.p.id) && !x.r.is_gk)
    for (let s = 1; s <= 5; s++) if (!map.has(s) && rest.length) map.set(s, rest.shift().p.id)
    saveAll(map)
  }
  const setFormation = async (f) => {
    const { error } = await api.update('matches', { id: m.id }, { [fKey]: f })
    if (error) return toast('Erro: ' + error.message, 'erro')
    if (bySlot.size) await saveAll(bySlot, f)
  }
  const clearAll = () => saveAll(new Map())
  const slots = formationSlots(formation)
  const bench = roster.filter((x) => slotOf(x.p.id) == null)

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        {[homeId, awayId].map((t) => <button key={t} onClick={() => setSide(t)} className={`p-2 rounded-xl border flex items-center gap-2 ${side === t ? 'border-violeta bg-violeta/20' : 'border-line'}`}><Crest team={ed.teamById.get(t)} size={24} /><span className="text-white text-sm truncate">{ed.teamById.get(t)?.name}</span></button>)}
      </div>
      {started && <p className="text-xs text-amber-200/90 bg-amber-500/10 border border-amber-500/30 rounded-xl p-3">O jogo já começou. Mudar aqui altera quem começou jogando. Para trocar alguém agora, use o botão 🔁 Troca no painel de lances.</p>}
      <div>
        <p className="text-xs text-prata/70 mb-2">Formação (goleiro + 5 na linha)</p>
        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {FORMATIONS.map((f) => <button key={f} onClick={() => setFormation(f)} className={`px-3.5 py-2 rounded-full text-sm border tabular-nums whitespace-nowrap ${formation === f ? 'bg-white text-midnight border-white font-semibold' : 'border-line text-prata'}`}>{f}</button>)}
        </div>
      </div>
      <div className="relative w-full aspect-[10/9] rounded-2xl overflow-hidden" style={{ background: 'repeating-linear-gradient(180deg,#0b1430 0 12.5%,#0d1836 12.5% 25%)' }}>
        <svg viewBox="0 0 300 270" className="absolute inset-0 w-full h-full" preserveAspectRatio="none" aria-hidden="true">
          <g fill="none" stroke="rgba(197,206,221,.16)" strokeWidth="2"><rect x="6" y="4" width="288" height="262" /><path d="M110 4 a40 40 0 0 0 80 0" /><rect x="80" y="204" width="140" height="62" /><rect x="118" y="244" width="64" height="22" /></g>
        </svg>
        {slots.map((s) => {
          const pid = bySlot.get(s.slot); const p = pid ? ed.playerById.get(pid) : null
          return (
            <button key={s.slot} onClick={() => setSlotPick(s.slot)} className="absolute -translate-x-1/2 -translate-y-1/2 w-[24%] flex flex-col items-center press" style={{ left: `${s.x}%`, top: `${100 - s.y}%` }}>
              {p ? <Avatar player={p} size={48} ring="rgba(255,255,255,.25)" /> : <span className="w-12 h-12 rounded-full border-2 border-dashed border-white/35 grid place-items-center text-white/70 text-xl">+</span>}
              <span className="mt-1 max-w-full truncate text-[11px] font-semibold text-white">{p ? p.name : SLOT_ROLE_LABEL[s.role]}</span>
            </button>
          )
        })}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button className="btn-ghost" onClick={auto}><Wand2 size={16} />Preencher o resto</button>
        <button className="btn-ghost" onClick={clearAll}>Limpar escalação</button>
      </div>
      <Card className="p-3">
        <p className="text-sm text-white mb-2">Banco ({bench.length})</p>
        {bench.length === 0 ? <p className="text-xs text-prata/60">Todo o elenco está em campo.</p> : (
          <div className="flex flex-wrap gap-2">{bench.map(({ p, r }) => <span key={p.id} className="flex items-center gap-1.5 rounded-full bg-midnight border border-line pl-1 pr-2.5 py-1 text-xs text-white"><Avatar player={p} size={22} />{r?.number != null ? `${r.number} · ` : ''}{p.name}</span>)}</div>
        )}
        <p className="text-xs text-prata/50 mt-3">Toque numa posição do campo para escolher o jogador. A escalação aparece no site assim que você monta. Quem fica no banco só conta jogo se entrar numa troca.</p>
      </Card>

      <Sheet open={slotPick != null} onClose={() => setSlotPick(null)} title={slotPick != null ? `${SLOT_ROLE_LABEL[slots.find((s) => s.slot === slotPick)?.role] || 'Posição'} · quem joga aqui?` : ''}>
        {slotPick != null && (
          <div className="space-y-3">
            {bySlot.get(slotPick) && <button className="btn-ghost w-full" onClick={() => clearSlot(slotPick)}>Deixar a posição vazia</button>}
            <FaceGrid list={roster} onPick={(p) => assign(slotPick, p.id)} />
            <p className="text-xs text-prata/50">Escolher quem já está em outra posição troca os dois de lugar.</p>
          </div>
        )}
      </Sheet>
    </div>
  )
}

function MotmEditor({ m, ed, live, homeId, awayId }) {
  const api = useApi(); const toast = useToast()
  const list = [...rosterOf(ed, homeId, m.id), ...rosterOf(ed, awayId, m.id)]
    .map((x) => ({ ...x, nota: live.ratings.get(x.p.id)?.value ?? null }))
    .sort((a, b) => (b.nota ?? -1) - (a.nota ?? -1))
  const pick = async (pid) => {
    const { error } = await api.update('matches', { id: m.id }, { motm_player_id: pid === m.motm_player_id ? null : pid })
    if (error) toast('Erro: ' + error.message, 'erro'); else toast(pid === m.motm_player_id ? 'Craque removido' : 'Craque da partida definido')
  }
  return (
    <Card className="p-3">
      <p className="text-sm text-white">Craque da partida</p>
      <p className="text-xs text-prata/60 mb-3">A lista está em ordem de nota. A escolha do craque continua sendo sua.</p>
      <div className="divide-y divide-line/60">
        {list.map(({ p, r, nota }) => (
          <button key={p.id} onClick={() => pick(p.id)} className={`w-full flex items-center gap-3 py-2 px-1 text-left ${m.motm_player_id === p.id ? 'bg-amber-400/10' : ''}`}>
            <Avatar player={p} size={34} ring={m.motm_player_id === p.id ? '#F5C542' : undefined} />
            <span className="flex-1 min-w-0 text-sm text-white truncate">{p.name} <span className="text-prata/50 text-xs">· {ed.teamById.get(r.team_id)?.short_name}</span></span>
            {m.motm_player_id === p.id && <span className="text-[11px] text-amber-300">craque</span>}
            {nota != null ? <NotaBadge value={nota} /> : <span className="text-xs text-prata/40 w-8 text-center">–</span>}
          </button>
        ))}
      </div>
    </Card>
  )
}

function NotaEditor() {
  const { settings } = useData()
  const api = useApi(); const toast = useToast()
  const [f, setF] = useState(() => notaConfig(settings))
  const num = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value === '' ? '' : Number(e.target.value) }))
  const save = async () => {
    const clean = { ...f }
    for (const k of Object.keys(NOTA_PADRAO)) if (k !== 'publica' && (clean[k] === '' || Number.isNaN(Number(clean[k])))) clean[k] = NOTA_PADRAO[k]
    const { error } = await api.upsert('settings', { key: 'nota', value: clean })
    if (error) return toast('Erro: ' + error.message, 'erro')
    setF(clean); toast('Pesos da nota salvos. As notas foram recalculadas.')
  }
  return (
    <Card className="p-4 space-y-4">
      <div>
        <p className="text-white font-semibold">Como a nota é calculada</p>
        <p className="text-xs text-prata/70 mt-1">Todo jogador que entra em campo começa com a nota inicial. Cada lance soma ou tira o valor abaixo, e a nota fica entre o mínimo e o máximo. Mudar um peso recalcula as notas de todos os jogos.</p>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Field label="Nota inicial"><input type="number" step="0.5" inputMode="decimal" value={f.base} onChange={num('base')} /></Field>
        <Field label="Mínimo"><input type="number" step="0.5" inputMode="decimal" value={f.min} onChange={num('min')} /></Field>
        <Field label="Máximo"><input type="number" step="0.5" inputMode="decimal" value={f.max} onChange={num('max')} /></Field>
      </div>
      <div className="divide-y divide-line/60 rounded-xl border border-line">
        {NOTA_CAMPOS.map(([k, label]) => (
          <label key={k} className="flex items-center gap-3 px-3 py-2">
            <span className="flex-1 text-sm text-white">{label}</span>
            <input className="w-24 text-right py-1.5" type="number" step="0.05" inputMode="decimal" value={f[k]} onChange={num(k)} />
          </label>
        ))}
      </div>
      <label className="flex items-center gap-2 text-sm text-white"><input type="checkbox" className="w-5 h-5" checked={f.publica !== false} onChange={(e) => setF((x) => ({ ...x, publica: e.target.checked }))} />Mostrar as notas no site</label>
      <div className="grid grid-cols-2 gap-2">
        <button className="btn-ghost" onClick={() => setF({ ...NOTA_PADRAO })}>Voltar ao padrão</button>
        <button className="btn-primary" onClick={save}>Salvar pesos</button>
      </div>
    </Card>
  )
}

function ClockSheet({ m, sec, onClose }) {
  const api = useApi(); const toast = useToast()
  const [mm, setMm] = useState(Math.floor(sec / 60)), [ss, setSs] = useState(sec % 60)
  const save = async () => {
    const v = Math.max(0, Number(mm) * 60 + Number(ss))
    const { error } = await api.update('matches', { id: m.id }, { elapsed_before: v, period_started_at: m.clock_running ? api.serverIso() : null })
    if (error) return toast('Erro: ' + error.message, 'erro')
    toast('Cronômetro corrigido'); onClose()
  }
  return (
    <Sheet open onClose={onClose} title="Corrigir cronômetro">
      <p className="text-sm text-prata/70 mb-3">Tempo corrido no {m.period}º tempo. Todos os aparelhos passam a mostrar este valor.</p>
      <div className="grid grid-cols-2 gap-2 mb-4"><Field label="Minutos"><input type="number" min="0" value={mm} onChange={(e) => setMm(e.target.value)} /></Field><Field label="Segundos"><input type="number" min="0" max="59" value={ss} onChange={(e) => setSs(e.target.value)} /></Field></div>
      <button className="btn-primary w-full" onClick={save}>Aplicar</button>
    </Sheet>
  )
}


function MatchDataEditor({ m, ed, ko, homeId, awayId }) {
  const api = useApi(); const toast = useToast()
  const [f, setF] = useState({ scheduled_at: toLocalInput(m.scheduled_at), venue: m.venue || '', youtube_url: m.youtube_url || '', half_minutes: m.half_minutes, round: m.round ?? '', pen_home: m.pen_home ?? '', pen_away: m.pen_away ?? '', home_team_id: m.home_team_id || '', away_team_id: m.away_team_id || '', status: m.status, notes: m.notes || '' })
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }))
  const save = async () => {
    const p = {
      scheduled_at: fromLocalInput(f.scheduled_at), venue: f.venue || null, youtube_url: f.youtube_url || null, half_minutes: Number(f.half_minutes) || 10,
      round: f.round === '' ? null : Number(f.round), notes: f.notes || null,
      pen_home: f.pen_home === '' ? null : Number(f.pen_home), pen_away: f.pen_away === '' ? null : Number(f.pen_away),
      home_team_id: f.home_team_id || null, away_team_id: f.away_team_id || null
    }
    if (f.status === 'adiado' || (m.status === 'adiado' && f.status === 'agendado')) p.status = f.status
    const { error } = await api.update('matches', { id: m.id }, p)
    if (error) return toast('Erro: ' + error.message, 'erro')
    toast('Dados do jogo salvos')
  }
  return (
    <Card className="p-4 space-y-3">
      <Field label="Data e horário"><input type="datetime-local" value={f.scheduled_at} onChange={set('scheduled_at')} /></Field>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Minutos por tempo"><input type="number" min="1" value={f.half_minutes} onChange={set('half_minutes')} /></Field>
        {!ko && <Field label="Rodada"><input type="number" min="1" value={f.round} onChange={set('round')} /></Field>}
      </div>
      <Field label="Local (se diferente do padrão)"><input value={f.venue} onChange={set('venue')} placeholder={ed.edition?.venue || ''} /></Field>
      <Field label="Link do YouTube (transmissão ou melhores momentos)"><input value={f.youtube_url} onChange={set('youtube_url')} placeholder="https://youtube.com/..." /></Field>
      {ko && (
        <div className="grid grid-cols-2 gap-2">
          <Field label={`Pênaltis ${ed.teamById.get(homeId)?.short_name || 'casa'}`}><input type="number" min="0" value={f.pen_home} onChange={set('pen_home')} /></Field>
          <Field label={`Pênaltis ${ed.teamById.get(awayId)?.short_name || 'fora'}`}><input type="number" min="0" value={f.pen_away} onChange={set('pen_away')} /></Field>
        </div>
      )}
      <div className="grid grid-cols-2 gap-2">
        <Field label="Equipe 1"><select value={f.home_team_id} onChange={set('home_team_id')}><option value="">{ko ? 'Automático' : '—'}</option>{ed.teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></Field>
        <Field label="Equipe 2"><select value={f.away_team_id} onChange={set('away_team_id')}><option value="">{ko ? 'Automático' : '—'}</option>{ed.teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></Field>
      </div>
      {(m.status === 'agendado' || m.status === 'adiado') && <Field label="Situação"><select value={f.status} onChange={set('status')}><option value="agendado">Agendado</option><option value="adiado">Adiado</option></select></Field>}
      <Field label="Observações"><textarea rows={2} value={f.notes} onChange={set('notes')} /></Field>
      <button className="btn-primary w-full" onClick={save}>Salvar</button>
    </Card>
  )
}
