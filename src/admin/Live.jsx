import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Pause, Play, Square, Timer, Undo2 } from 'lucide-react'
import { useData, useEdition, useServerNow } from '../lib/store'
import { bracket, bracketUpdates, clockText, elapsedSeconds, eventMinute, isDone, isLive, KNOCKOUT, PHASE_LABEL, ROLE_LABEL, scoreOf, standings } from '../lib/compute'
import { fromLocalInput, toLocalInput } from '../lib/format'
import { Avatar, Card, Crest } from '../components/ui'
import Pitch from '../components/Pitch'
import { useApi } from './api'
import { Confirm, Field, Sheet, useToast } from './kit'

const ICON = { gol: '⚽', gol_contra: '⚽', amarelo: '🟨', vermelho: '🟥' }

export default function LiveControl() {
  const { id } = useParams()
  const { data } = useData()
  const m0 = data.matches.find((x) => x.id === id)
  const ed = useEdition(m0?.edition_id)
  const api = useApi()
  const toast = useToast()
  const now = useServerNow(true)
  const [busy, setBusy] = useState(false)
  const [sheet, setSheet] = useState(null) // {kind:'gol', team} | {kind:'cartao'} | {kind:'relogio'} | {kind:'editar', ev}
  const [ask, setAsk] = useState(null)
  const [tab, setTab] = useState('lances')

  const b = useMemo(() => (m0 ? bracket({ matches: ed.matches, table: ed.table, events: ed.events }).find((x) => x.match.id === m0.id) : null), [m0, ed])
  if (!m0) return <p className="text-prata">Partida não encontrada.</p>
  const homeId = m0.home_team_id || b?.home.teamId, awayId = m0.away_team_id || b?.away.teamId
  const m = { ...m0, home_team_id: homeId, away_team_id: awayId }
  const home = ed.teamById.get(homeId), away = ed.teamById.get(awayId)
  const [gh, ga] = scoreOf(m, ed.events)
  const sec = elapsedSeconds(m0, now)
  const evs = ed.events.filter((e) => e.match_id === id).sort((a, c) => c.period - a.period || c.second - a.second || c.created_at.localeCompare(a.created_at))
  const ko = KNOCKOUT.includes(m0.phase)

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
        </div>
      </Card>

      {(isLive(m0) || isDone(m0)) && (
        <div className="grid grid-cols-2 gap-2">
          <button className="rounded-2xl py-5 font-display font-black italic uppercase text-lg" style={{ background: home?.color_primary, color: contrastFor(home) }} onClick={() => setSheet({ kind: 'gol', team: homeId })}>⚽ Gol {home?.short_name}</button>
          <button className="rounded-2xl py-5 font-display font-black italic uppercase text-lg" style={{ background: away?.color_primary, color: contrastFor(away) }} onClick={() => setSheet({ kind: 'gol', team: awayId })}>⚽ Gol {away?.short_name}</button>
          <button className="btn-ghost col-span-2 py-3" onClick={() => setSheet({ kind: 'cartao' })}>🟨 🟥 Cartão</button>
        </div>
      )}

      <div className="flex gap-2 overflow-x-auto no-scrollbar">
        {[['lances', 'Lances'], ['escalacao', 'Escalação'], ['craque', 'Craque'], ['jogo', 'Dados do jogo']].map(([v, l]) => (
          <button key={v} onClick={() => setTab(v)} className={`px-4 py-2 rounded-full text-sm whitespace-nowrap border ${tab === v ? 'bg-white text-midnight border-white font-semibold' : 'bg-ink border-line text-prata/80'}`}>{l}</button>
        ))}
      </div>

      {tab === 'lances' && (
        <Card className="divide-y divide-line/70">
          {evs.length === 0 && <p className="p-4 text-sm text-prata/60">Nenhum lance registrado.</p>}
          {evs.map((e) => {
            const p = ed.playerById.get(e.player_id), as = ed.playerById.get(e.assist_player_id), t = ed.teamById.get(e.team_id)
            return (
              <div key={e.id} className="flex items-center gap-3 px-4 py-3">
                <span className="w-9 text-xs text-prata/70 tabular-nums">{eventMinute(e, m0)}'</span>
                <span>{ICON[e.type]}</span>
                <div className="flex-1 min-w-0 text-sm">
                  <p className="text-white truncate">{p?.name || '—'}{e.type === 'gol_contra' ? ' (contra)' : ''} <span className="text-prata/50">· {t?.short_name}</span></p>
                  {as && <p className="text-xs text-prata/60">Assist.: {as.name}</p>}
                </div>
                <button className="text-xs text-violeta px-2 py-1" onClick={() => setSheet({ kind: 'editar', ev: e })}>Editar</button>
                <button className="text-xs text-red-300 px-2 py-1" onClick={() => setAsk({ text: 'Desfazer este lance?', yes: 'Desfazer', danger: true, fn: () => run(() => api.remove('events', { id: e.id }), 'Lance desfeito') })}>Desfazer</button>
              </div>
            )
          })}
        </Card>
      )}

      {tab === 'escalacao' && <LineupEditor m={m} ed={ed} homeId={homeId} awayId={awayId} />}
      {tab === 'craque' && <MotmEditor m={m0} ed={ed} homeId={homeId} awayId={awayId} />}
      {tab === 'jogo' && <MatchDataEditor m={m0} ed={ed} ko={ko} homeId={homeId} awayId={awayId} />}

      {sheet?.kind === 'gol' && <GoalSheet key={sheet.team} m={m} ed={ed} teamId={sheet.team} sec={sec} onClose={() => setSheet(null)} />}
      {sheet?.kind === 'cartao' && <CardSheet m={m} ed={ed} sec={sec} onClose={() => setSheet(null)} />}
      {sheet?.kind === 'editar' && <EditEventSheet m={m} ed={ed} ev={sheet.ev} onClose={() => setSheet(null)} />}
      {sheet?.kind === 'relogio' && <ClockSheet m={m0} sec={sec} onClose={() => setSheet(null)} />}
      <Confirm open={!!ask} text={ask?.text} yes={ask?.yes} danger={ask?.danger} onNo={() => setAsk(null)} onYes={() => { const f = ask.fn; setAsk(null); f() }} />
    </div>
  )
}

function contrastFor(t) {
  if (!t) return '#fff'
  const h = t.color_primary.replace('#', ''); const n = parseInt(h, 16)
  return (((n >> 16) & 255) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 150 ? '#05091C' : '#fff'
}

function rosterOf(ed, teamId, matchId) {
  const played = new Set(ed.matchPlayers.filter((mp) => mp.match_id === matchId && mp.team_id === teamId).map((mp) => mp.player_id))
  return ed.rosters.filter((r) => r.team_id === teamId)
    .map((r) => ({ r, p: ed.playerById.get(r.player_id), on: played.has(r.player_id) }))
    .filter((x) => x.p)
    .sort((a, b) => (b.on - a.on) || (a.r.is_gk - b.r.is_gk) || (a.r.number ?? 99) - (b.r.number ?? 99) || a.p.name.localeCompare(b.p.name))
}

function PlayerGrid({ list, onPick, selected, extra }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {extra}
      {list.map(({ p, r, on }) => (
        <button key={p.id} type="button" onClick={() => onPick(p.id)}
          className={`flex items-center gap-2 p-2 rounded-xl border text-left ${selected === p.id ? 'border-violeta bg-violeta/20' : 'border-line bg-midnight'} ${on ? '' : 'opacity-70'}`}>
          <Avatar player={p} size={34} />
          <span className="text-sm text-white leading-tight min-w-0 truncate">{r?.number != null ? `${r.number} · ` : ''}{p.name}</span>
        </button>
      ))}
    </div>
  )
}

function GoalSheet({ m, ed, teamId, sec, onClose }) {
  const api = useApi(); const toast = useToast()
  const [own, setOwn] = useState(false)
  const [scorer, setScorer] = useState(null)
  const [assist, setAssist] = useState(undefined)
  const [busy, setBusy] = useState(false)
  const [eid] = useState(api.uuid)
  const otherId = teamId === m.home_team_id ? m.away_team_id : m.home_team_id
  const scorerList = rosterOf(ed, own ? otherId : teamId, m.id)
  const assistList = rosterOf(ed, teamId, m.id).filter((x) => x.p.id !== scorer)
  const team = ed.teamById.get(teamId)
  const save = async () => {
    setBusy(true)
    const { error } = await api.insert('events', { id: eid, match_id: m.id, edition_id: m.edition_id, type: own ? 'gol_contra' : 'gol', team_id: teamId, player_id: scorer, assist_player_id: own ? null : (assist || null), period: m.period || 1, second: sec })
    setBusy(false)
    if (error && !String(error.message).includes('duplicate')) return toast('Erro: ' + error.message, 'erro')
    toast(`Gol do ${team?.name} registrado`); onClose()
  }
  return (
    <Sheet open onClose={onClose} title={`Gol · ${team?.name}`}>
      <div className="space-y-4">
        <label className="flex items-center gap-2 text-sm text-prata"><input type="checkbox" className="w-5 h-5" checked={own} onChange={(e) => { setOwn(e.target.checked); setScorer(null) }} />Gol contra (marcado por jogador do adversário)</label>
        <div><p className="text-xs text-prata/70 mb-2">{own ? 'Quem fez contra' : 'Quem marcou'}</p><PlayerGrid list={scorerList} selected={scorer} onPick={setScorer} /></div>
        {!own && scorer && (
          <div><p className="text-xs text-prata/70 mb-2">Assistência</p>
            <PlayerGrid list={assistList} selected={assist} onPick={setAssist}
              extra={<button type="button" onClick={() => setAssist(null)} className={`p-2 rounded-xl border text-sm ${assist === null ? 'border-violeta bg-violeta/20 text-white' : 'border-line bg-midnight text-prata'}`}>Sem assistência</button>} />
          </div>
        )}
        <button className="btn-primary w-full py-3.5" disabled={busy || !scorer || (!own && assist === undefined)} onClick={save}>Confirmar gol · {clockText(sec)}</button>
      </div>
    </Sheet>
  )
}

function CardSheet({ m, ed, sec, onClose }) {
  const api = useApi(); const toast = useToast()
  const [team, setTeam] = useState(m.home_team_id)
  const [player, setPlayer] = useState(null)
  const [busy, setBusy] = useState(false)
  const [eid] = useState(api.uuid)
  const save = async (type) => {
    setBusy(true)
    const { error } = await api.insert('events', { id: eid, match_id: m.id, edition_id: m.edition_id, type, team_id: team, player_id: player, period: m.period || 1, second: sec })
    setBusy(false)
    if (error && !String(error.message).includes('duplicate')) return toast('Erro: ' + error.message, 'erro')
    toast('Cartão registrado'); onClose()
  }
  return (
    <Sheet open onClose={onClose} title="Cartão">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          {[m.home_team_id, m.away_team_id].map((t) => <button key={t} onClick={() => { setTeam(t); setPlayer(null) }} className={`p-2 rounded-xl border flex items-center gap-2 ${team === t ? 'border-violeta bg-violeta/20' : 'border-line'}`}><Crest team={ed.teamById.get(t)} size={24} /><span className="text-white text-sm">{ed.teamById.get(t)?.name}</span></button>)}
        </div>
        <PlayerGrid list={rosterOf(ed, team, m.id)} selected={player} onPick={setPlayer} />
        <div className="grid grid-cols-2 gap-2">
          <button className="btn py-3.5 bg-yellow-400 text-midnight" disabled={busy || !player} onClick={() => save('amarelo')}>Amarelo</button>
          <button className="btn py-3.5 bg-red-600 text-white" disabled={busy || !player} onClick={() => save('vermelho')}>Vermelho</button>
        </div>
      </div>
    </Sheet>
  )
}

function EditEventSheet({ m, ed, ev, onClose }) {
  const api = useApi(); const toast = useToast()
  const [player, setPlayer] = useState(ev.player_id)
  const [assist, setAssist] = useState(ev.assist_player_id)
  const [period, setPeriod] = useState(ev.period)
  const [minute, setMinute] = useState(Math.floor(ev.second / 60) + 1)
  const goal = ev.type === 'gol' || ev.type === 'gol_contra'
  const scorerTeam = ev.type === 'gol_contra' ? (ev.team_id === m.home_team_id ? m.away_team_id : m.home_team_id) : (goal ? ev.team_id : ed.rosters.find((r) => r.player_id === ev.player_id)?.team_id ?? ev.team_id)
  const save = async () => {
    const { error } = await api.update('events', { id: ev.id }, { player_id: player, assist_player_id: ev.type === 'gol' ? assist : null, period: Number(period), second: Math.max(0, (Number(minute) - 1) * 60) })
    if (error) return toast('Erro: ' + error.message, 'erro')
    toast('Lance corrigido'); onClose()
  }
  return (
    <Sheet open onClose={onClose} title="Corrigir lance">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          <Field label="Tempo"><select value={period} onChange={(e) => setPeriod(e.target.value)}><option value={1}>1º tempo</option><option value={2}>2º tempo</option></select></Field>
          <Field label="Minuto do tempo"><input type="number" min="1" value={minute} onChange={(e) => setMinute(e.target.value)} /></Field>
        </div>
        <div><p className="text-xs text-prata/70 mb-2">Jogador</p><PlayerGrid list={rosterOf(ed, scorerTeam, m.id)} selected={player} onPick={setPlayer} /></div>
        {ev.type === 'gol' && <div><p className="text-xs text-prata/70 mb-2">Assistência</p><PlayerGrid list={rosterOf(ed, ev.team_id, m.id).filter((x) => x.p.id !== player)} selected={assist} onPick={setAssist}
          extra={<button type="button" onClick={() => setAssist(null)} className={`p-2 rounded-xl border text-sm ${assist === null ? 'border-violeta bg-violeta/20 text-white' : 'border-line text-prata'}`}>Sem assistência</button>} /></div>}
        <button className="btn-primary w-full" onClick={save}>Salvar correção</button>
      </div>
    </Sheet>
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

function LineupEditor({ m, ed, homeId, awayId }) {
  const api = useApi(); const toast = useToast()
  const [side, setSide] = useState(homeId)
  const list = rosterOf(ed, side, m.id)
  const mps = ed.matchPlayers.filter((mp) => mp.match_id === m.id && mp.team_id === side)
  const mpOf = (pid) => mps.find((x) => x.player_id === pid)
  const toggle = async (pid, r) => {
    const cur = mpOf(pid)
    const res = cur ? await api.remove('match_players', { match_id: m.id, player_id: pid })
      : await api.insert('match_players', { match_id: m.id, player_id: pid, team_id: side, role: r.is_gk ? 'goleiro' : 'reserva' })
    if (res.error) toast('Erro: ' + res.error.message, 'erro')
  }
  const all = async () => {
    const rows = list.filter((x) => !mpOf(x.p.id)).map((x) => ({ match_id: m.id, player_id: x.p.id, team_id: side, role: x.r.is_gk ? 'goleiro' : 'reserva' }))
    if (!rows.length) return
    const { error } = await api.upsert('match_players', rows)
    if (error) toast('Erro: ' + error.message, 'erro'); else toast('Elenco confirmado no jogo')
  }
  const setRole = async (pid, role) => {
    const { error } = await api.update('match_players', { match_id: m.id, player_id: pid }, { role, x: null, y: null })
    if (error) toast('Erro: ' + error.message, 'erro')
  }
  const move = async (pid, x, y) => { await api.update('match_players', { match_id: m.id, player_id: pid }, { x, y }) }
  const team = ed.teamById.get(side)
  const items = mps.map((mp) => ({ player: ed.playerById.get(mp.player_id), role: mp.role, x: mp.x, y: mp.y, number: ed.rosters.find((r) => r.player_id === mp.player_id)?.number })).filter((i) => i.player)
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        {[homeId, awayId].map((t) => <button key={t} onClick={() => setSide(t)} className={`p-2 rounded-xl border flex items-center gap-2 ${side === t ? 'border-violeta bg-violeta/20' : 'border-line'}`}><Crest team={ed.teamById.get(t)} size={24} /><span className="text-white text-sm truncate">{ed.teamById.get(t)?.name}</span></button>)}
      </div>
      <Card className="p-3">
        <div className="flex items-center justify-between mb-2"><p className="text-sm text-white">Quem jogou</p><button className="text-xs text-violeta" onClick={all}>Marcar todos</button></div>
        <div className="divide-y divide-line/60">
          {list.map(({ p, r }) => {
            const cur = mpOf(p.id)
            return (
              <div key={p.id} className="flex items-center gap-2 py-2">
                <input type="checkbox" className="w-5 h-5 shrink-0" checked={!!cur} onChange={() => toggle(p.id, r)} />
                <Avatar player={p} size={30} />
                <span className="flex-1 text-sm text-white truncate">{p.name}</span>
                {cur && <select className="w-32 py-1.5 text-sm" value={cur.role} onChange={(e) => setRole(p.id, e.target.value)}>{Object.entries(ROLE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>}
              </div>
            )
          })}
        </div>
        <p className="text-xs text-prata/50 mt-2">Só quem está marcado conta "partida disputada" nas estatísticas. Quem fica como goleiro em jogo sem gol sofrido soma no ranking de goleiros.</p>
      </Card>
      {items.some((i) => i.role !== 'reserva') && <div><p className="text-sm text-prata/70 mb-2">Arraste no campo para mostrar a formação:</p><Pitch items={items} color={team?.color_primary} editable onMove={move} /></div>}
    </div>
  )
}

function MotmEditor({ m, ed, homeId, awayId }) {
  const api = useApi(); const toast = useToast()
  const list = [...rosterOf(ed, homeId, m.id), ...rosterOf(ed, awayId, m.id)]
  const pick = async (pid) => {
    const { error } = await api.update('matches', { id: m.id }, { motm_player_id: pid === m.motm_player_id ? null : pid })
    if (error) toast('Erro: ' + error.message, 'erro'); else toast(pid === m.motm_player_id ? 'Craque removido' : 'Craque da partida definido')
  }
  return <Card className="p-3"><p className="text-sm text-white mb-3">Craque da partida</p><PlayerGrid list={list} selected={m.motm_player_id} onPick={pick} /></Card>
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
