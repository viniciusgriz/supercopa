// Toda a lógica esportiva: placar, cronômetro, classificação, chaveamento e estatísticas.
// Tudo é calculado a partir dos registros feitos no painel. Nada é inventado.
import { matchLive } from './live'

export const PHASE_LABEL = {
  grupos: 'Fase de classificação', quartas: 'Quartas de final', semi: 'Semifinal',
  final: 'Final', terceiro: 'Disputa de 3º lugar', amistoso: 'Amistoso'
}
export const PHASE_SHORT = { grupos: 'Classificação', quartas: 'Quartas', semi: 'Semi', final: 'Final', terceiro: '3º lugar', amistoso: 'Amistoso' }
export const KNOCKOUT = ['quartas', 'semi', 'final', 'terceiro']
export const ROLE_LABEL = { goleiro: 'Goleiro', fixo: 'Fixo', ala: 'Ala', meio: 'Meio-campista', pivo: 'Pivô', reserva: 'Reserva' }

export const roleText = (r) => (r?.is_gk ? 'Goleiro' : ROLE_LABEL[r?.position] || 'Linha')

export const isLive = (m) => m?.status === 'ao_vivo' || m?.status === 'intervalo'
export const isDone = (m) => m?.status === 'encerrado'

// ---------- cronômetro sincronizado pelo horário do servidor ----------
export function elapsedSeconds(m, serverNowMs) {
  if (!m) return 0
  let s = m.elapsed_before || 0
  if (m.clock_running && m.period_started_at) {
    s += Math.max(0, (serverNowMs - Date.parse(m.period_started_at)) / 1000)
  }
  return Math.floor(s)
}
export function clockText(sec) {
  const mm = Math.floor(sec / 60), ss = sec % 60
  return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`
}
export function eventMinute(ev, m) {
  const half = m?.half_minutes || 10
  return Math.floor((ev.second || 0) / 60) + 1 + ((ev.period || 1) - 1) * half
}

// ---------- placar ----------
export function scoreOf(m, events) {
  let h = 0, a = 0
  for (const e of events) {
    if (e.match_id !== m.id) continue
    if (e.type !== 'gol' && e.type !== 'gol_contra') continue
    if (e.team_id === m.home_team_id) h++
    else if (e.team_id === m.away_team_id) a++
  }
  return [h, a]
}

export function winnerOf(m, events) {
  if (!isDone(m)) return null
  if (m.winner_team_id) return m.winner_team_id
  const [h, a] = scoreOf(m, events)
  if (h > a) return m.home_team_id
  if (a > h) return m.away_team_id
  if (m.pen_home != null && m.pen_away != null) {
    if (m.pen_home > m.pen_away) return m.home_team_id
    if (m.pen_away > m.pen_home) return m.away_team_id
  }
  return null
}

// ---------- classificação geral ----------
const CRITERIA_LABEL = {
  pontos: 'Pontos', vitorias: 'Vitórias', saldo: 'Saldo de gols', gols_pro: 'Gols marcados',
  confronto: 'Confronto direto', menos_vermelhos: 'Menos cartões vermelhos', menos_amarelos: 'Menos cartões amarelos',
  gols_contra: 'Menos gols sofridos'
}
export const criteriaLabel = (c) => CRITERIA_LABEL[c] || c
export const ALL_CRITERIA = Object.keys(CRITERIA_LABEL)

export function standings({ teams, matches, events, tiebreakers, includeLive = true }) {
  const rows = new Map()
  for (const t of teams) rows.set(t.id, { team: t, J: 0, V: 0, E: 0, D: 0, GP: 0, GC: 0, SG: 0, Pts: 0, ama: 0, ver: 0, form: [], live: false })
  const group = matches
    .filter((m) => m.phase === 'grupos' && (isDone(m) || (includeLive && isLive(m))))
    .sort(matchOrder)
  for (const m of group) {
    const h = rows.get(m.home_team_id), a = rows.get(m.away_team_id)
    if (!h || !a) continue
    const [gh, ga] = scoreOf(m, events)
    for (const [r, gf, gc] of [[h, gh, ga], [a, ga, gh]]) {
      r.J++; r.GP += gf; r.GC += gc
      if (isLive(m)) r.live = true
      if (gf > gc) { r.V++; r.Pts += 3; r.form.push({ r: 'V', m }) }
      else if (gf === gc) { r.E++; r.Pts += 1; r.form.push({ r: 'E', m }) }
      else { r.D++; r.form.push({ r: 'D', m }) }
    }
  }
  for (const e of events) {
    const m = matches.find((x) => x.id === e.match_id)
    if (!m || m.phase !== 'grupos') continue
    const r = rows.get(e.team_id)
    if (!r) continue
    if (e.type === 'amarelo') r.ama++
    if (e.type === 'vermelho') r.ver++
  }
  const list = [...rows.values()].map((r) => ({ ...r, SG: r.GP - r.GC, pct: r.J ? Math.round((r.Pts / (r.J * 3)) * 100) : 0 }))
  const crit = tiebreakers?.length ? tiebreakers : ['pontos', 'vitorias', 'saldo', 'gols_pro']
  const direct = (x, y) => {
    const m = group.find((g) => (g.home_team_id === x.team.id && g.away_team_id === y.team.id) || (g.home_team_id === y.team.id && g.away_team_id === x.team.id))
    if (!m) return 0
    const [gh, ga] = scoreOf(m, events)
    const xg = m.home_team_id === x.team.id ? gh - ga : ga - gh
    return -xg
  }
  list.sort((x, y) => {
    for (const c of crit) {
      let d = 0
      if (c === 'pontos') d = y.Pts - x.Pts
      else if (c === 'vitorias') d = y.V - x.V
      else if (c === 'saldo') d = y.SG - x.SG
      else if (c === 'gols_pro') d = y.GP - x.GP
      else if (c === 'gols_contra') d = x.GC - y.GC
      else if (c === 'confronto') d = direct(x, y)
      else if (c === 'menos_vermelhos') d = x.ver - y.ver
      else if (c === 'menos_amarelos') d = x.ama - y.ama
      if (d) return d
    }
    return (x.team.sort || 0) - (y.team.sort || 0)
  })
  list.forEach((r, i) => { r.pos = i + 1; r.form = r.form.slice(-5) })
  return list
}

export function matchOrder(a, b) {
  const ta = a.scheduled_at ? Date.parse(a.scheduled_at) : Infinity
  const tb = b.scheduled_at ? Date.parse(b.scheduled_at) : Infinity
  if (ta !== tb) return ta - tb
  return (a.sort || 0) - (b.sort || 0)
}

export function groupStageDone(matches) {
  const g = matches.filter((m) => m.phase === 'grupos')
  return g.length > 0 && g.every(isDone)
}

// Zona de cada posição, conforme o formato da edição.
export function zoneOf(pos, format) {
  const direct = format?.direct_semi ?? 1
  const [qa, qb] = format?.quarters ?? [2, 7]
  if (pos <= direct) return 'semi'
  if (pos >= qa && pos <= qb) return 'quartas'
  return 'fora'
}

// ---------- mata-mata: quem ocupa cada vaga ----------
export function resolveSlot(source, { table, groupDone, groupStarted = true, byCode, events }) {
  if (!source) return { teamId: null, provisional: false }
  const [kind, val] = source.split(':')
  if (kind === 'pos') {
    if (!groupStarted) return { teamId: null, provisional: false }
    const row = table[Number(val) - 1]
    return { teamId: row?.team.id || null, provisional: !groupDone }
  }
  if (kind === 'win') {
    const m = byCode[val]
    const w = m ? winnerOf(m, events) : null
    return { teamId: w, provisional: false }
  }
  return { teamId: null, provisional: false }
}

export function bracket({ matches, table, events }) {
  const ko = matches.filter((m) => KNOCKOUT.includes(m.phase))
  const byCode = Object.fromEntries(ko.map((m) => [m.code, m]))
  const groupDone = groupStageDone(matches)
  // antes do primeiro jogo, a tabela zerada não diz nada: mostra só "2º colocado", "Vencedor Q1" etc.
  const groupStarted = matches.some((m) => m.phase === 'grupos' && (isDone(m) || isLive(m)))
  return ko.sort(matchOrder).map((m) => {
    const h = m.home_team_id ? { teamId: m.home_team_id, provisional: false } : resolveSlot(m.home_source, { table, groupDone, groupStarted, byCode, events })
    const a = m.away_team_id ? { teamId: m.away_team_id, provisional: false } : resolveSlot(m.away_source, { table, groupDone, groupStarted, byCode, events })
    return { match: m, home: h, away: a }
  })
}

// O que o painel precisa gravar no mata-mata depois de um resultado confirmado.
export function bracketUpdates({ matches, table, events }) {
  const groupDone = groupStageDone(matches)
  const ko = matches.filter((m) => KNOCKOUT.includes(m.phase))
  const byCode = Object.fromEntries(ko.map((m) => [m.code, m]))
  const out = []
  for (const m of ko) {
    if (isDone(m) || isLive(m)) continue
    const patch = {}
    for (const side of ['home', 'away']) {
      const src = m[`${side}_source`]
      if (!src) continue
      const [kind] = src.split(':')
      if (kind === 'pos' && !groupDone) continue
      const r = resolveSlot(src, { table, groupDone, byCode, events })
      if (r.teamId && r.teamId !== m[`${side}_team_id`]) patch[`${side}_team_id`] = r.teamId
    }
    if (Object.keys(patch).length) out.push({ id: m.id, patch })
  }
  return out
}

// ---------- estatísticas individuais ----------
// Escalação, trocas e notas de cada partida já começada (ou com escalação divulgada).
export function liveByMatch(matches, matchPlayers = [], events = [], nota) {
  const out = new Map()
  const withLineup = new Set(matchPlayers.map((mp) => mp.match_id))
  for (const m of matches) {
    if (!(isDone(m) || isLive(m) || withLineup.has(m.id))) continue
    out.set(m.id, matchLive(m, matchPlayers, events, nota))
  }
  return out
}

export function playerStats({ editionId, players, rosters, matches, events, matchPlayers = [], lives, nota }) {
  const stats = new Map()
  const get = (pid) => {
    if (!stats.has(pid)) stats.set(pid, { pid, J: 0, G: 0, A: 0, GA: 0, ama: 0, ver: 0, motm: 0, cs: 0, contra: 0, matches: new Set(), notaSum: 0, notas: 0 })
    return stats.get(pid)
  }
  for (const r of rosters) if (r.edition_id === editionId) get(r.player_id)
  const L = lives || liveByMatch(matches.filter((m) => m.edition_id === editionId), matchPlayers, events, nota)
  for (const m of matches) {
    if (m.edition_id !== editionId || !(isDone(m) || isLive(m))) continue
    const lv = L.get(m.id)
    if (!lv) continue
    // conta jogo para quem começou, entrou na troca ou teve lance; reserva que não entrou não conta
    for (const pid of lv.played) get(pid).matches.add(m.id)
    for (const [pid, r] of lv.ratings) { const s = get(pid); s.notaSum += r.value; s.notas++ }
  }
  for (const e of events) {
    if (e.edition_id !== editionId) continue
    if (e.type === 'gol' && e.player_id) get(e.player_id).G++
    if (e.type === 'gol_contra' && e.player_id) get(e.player_id).contra++
    if (e.type === 'gol' && e.assist_player_id) get(e.assist_player_id).A++
    if (e.type === 'amarelo' && e.player_id) get(e.player_id).ama++
    if (e.type === 'vermelho' && e.player_id) get(e.player_id).ver++
  }
  for (const m of matches) {
    if (m.edition_id !== editionId) continue
    if (m.motm_player_id && isDone(m)) get(m.motm_player_id).motm++
    if (!isDone(m)) continue
    const lv = L.get(m.id)
    const [gh, ga] = scoreOf(m, events)
    for (const [teamId, conceded] of [[m.home_team_id, ga], [m.away_team_id, gh]]) {
      if (conceded !== 0) continue
      // goleiro que começou o jogo (ou, sem escalação por posição, quem foi marcado como goleiro)
      const gk = lv ? [...lv.players.values()].filter((p) => p.team === teamId && p.gk).map((p) => p.pid)
        : []
      const legacy = matchPlayers.find((mp) => mp.match_id === m.id && mp.team_id === teamId && mp.role === 'goleiro')
      const list = gk.length ? gk : legacy ? [legacy.player_id] : []
      for (const pid of list) get(pid).cs++
    }
  }
  const pById = new Map(players.map((p) => [p.id, p]))
  const rByPlayer = new Map(rosters.filter((r) => r.edition_id === editionId).map((r) => [r.player_id, r]))
  return [...stats.values()].map((s) => ({
    ...s,
    J: s.matches.size,
    GA: s.G + s.A,
    media: s.matches.size ? s.G / s.matches.size : 0,
    nota: s.notas ? Math.round((s.notaSum / s.notas) * 100) / 100 : 0,
    player: pById.get(s.pid),
    roster: rByPlayer.get(s.pid)
  })).filter((s) => s.player)
}

export const RANKINGS = [
  { key: 'G', label: 'Artilharia', short: 'Gols' },
  { key: 'A', label: 'Assistências', short: 'Assist.' },
  { key: 'GA', label: 'Participações em gols', short: 'G+A' },
  { key: 'media', label: 'Média de gols', short: 'Gols/jogo', fmt: (v) => v.toFixed(2).replace('.', ','), min: 'J' },
  { key: 'motm', label: 'Craque da partida', short: 'Prêmios' },
  { key: 'nota', label: 'Média de notas', short: 'Nota', fmt: (v) => v.toFixed(2), min: 'J', nota: true },
  { key: 'cards', label: 'Cartões', short: 'Cartões' },
  { key: 'cs', label: 'Goleiros sem sofrer gols', short: 'Jogos' }
]

export function ranking(stats, key) {
  if (key === 'cards') {
    return stats.filter((s) => s.ama + s.ver > 0)
      .sort((a, b) => b.ver - a.ver || b.ama - a.ama || a.player.name.localeCompare(b.player.name))
      .map((s, i) => ({ ...s, value: s.ama + s.ver, pos: i + 1 }))
  }
  const list = stats.filter((s) => (key === 'media' ? s.J > 0 && s.G > 0 : s[key] > 0))
    .sort((a, b) => b[key] - a[key] || (key === 'G' ? b.A - a.A : b.G - a.G) || a.player.name.localeCompare(b.player.name))
  let pos = 0, last = null
  return list.map((s, i) => {
    if (s[key] !== last) { pos = i + 1; last = s[key] }
    return { ...s, value: s[key], pos }
  })
}

// ---------- equipes ----------
export function teamForm(teamId, matches, events) {
  return matches.filter((m) => isDone(m) && (m.home_team_id === teamId || m.away_team_id === teamId))
    .sort(matchOrder).slice(-5).map((m) => {
      const [h, a] = scoreOf(m, events)
      const gf = m.home_team_id === teamId ? h : a, gc = m.home_team_id === teamId ? a : h
      const w = winnerOf(m, events)
      const r = gf > gc ? 'V' : gf < gc ? 'D' : (KNOCKOUT.includes(m.phase) && w ? (w === teamId ? 'V' : 'D') : 'E')
      return { r, m }
    })
}
