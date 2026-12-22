// Escalação ao vivo, trocas, notas dos jogadores e estatísticas da partida.
// Tudo sai dos lances lançados no painel durante o jogo. Nenhum número é estimado.

export const EV = {
  gol: { label: 'Gol', short: 'Gol', icon: '⚽' },
  gol_contra: { label: 'Gol contra', short: 'Gol contra', icon: '⚽' },
  chute_gol: { label: 'Finalização no gol', short: 'No gol', icon: '🎯' },
  chute_fora: { label: 'Finalização para fora', short: 'Pra fora', icon: '💨' },
  drible: { label: 'Drible', short: 'Drible', icon: '🌀' },
  desarme: { label: 'Desarme', short: 'Desarme', icon: '🛡️' },
  defesa: { label: 'Defesa do goleiro', short: 'Defesa', icon: '🧤' },
  penalti_defendido: { label: 'Pênalti defendido', short: 'Pênalti defendido', icon: '🧤' },
  penalti_perdido: { label: 'Pênalti perdido', short: 'Pênalti perdido', icon: '❌' },
  erro_gol: { label: 'Erro que virou gol', short: 'Erro → gol', icon: '⚠️' },
  amarelo: { label: 'Cartão amarelo', short: 'Amarelo', icon: '🟨' },
  vermelho: { label: 'Cartão vermelho', short: 'Vermelho', icon: '🟥' },
  sub: { label: 'Substituição', short: 'Troca', icon: '🔁' }
}
// Lances que aparecem na linha do tempo pública. Os demais entram nas notas e nas estatísticas.
export const KEY_EVENTS = new Set(['gol', 'gol_contra', 'amarelo', 'vermelho', 'sub', 'penalti_defendido', 'penalti_perdido'])

// Pesos padrão da nota. O organizador ajusta no painel (fica salvo em settings.nota).
export const NOTA_PADRAO = {
  base: 6, min: 3, max: 10,
  gol: 1.0, assist: 0.6, chute_gol: 0.2, chute_fora: 0, drible: 0.15, desarme: 0.15,
  defesa: 0.3, penalti_defendido: 1.0, penalti_perdido: -0.6, gol_contra: -0.8, erro_gol: -0.5,
  amarelo: -0.5, vermelho: -1.5,
  gk_gol_sofrido: -0.3, gk_sem_sofrer: 0.5, vitoria: 0.3, derrota: -0.2,
  publica: true
}
export const NOTA_CAMPOS = [
  ['gol', 'Gol'], ['assist', 'Assistência'], ['chute_gol', 'Finalização no gol'], ['chute_fora', 'Finalização para fora'],
  ['drible', 'Drible'], ['desarme', 'Desarme'], ['defesa', 'Defesa do goleiro'], ['penalti_defendido', 'Pênalti defendido'],
  ['penalti_perdido', 'Pênalti perdido'], ['gol_contra', 'Gol contra'], ['erro_gol', 'Erro que virou gol'],
  ['amarelo', 'Cartão amarelo'], ['vermelho', 'Cartão vermelho'],
  ['gk_gol_sofrido', 'Goleiro: cada gol sofrido'], ['gk_sem_sofrer', 'Goleiro: terminou sem sofrer gol'],
  ['vitoria', 'Vitória do time (no fim)'], ['derrota', 'Derrota do time (no fim)']
]
export const notaConfig = (settings) => ({ ...NOTA_PADRAO, ...(settings?.nota || {}) })

// ---------- formações do society: goleiro + 5 na linha ----------
export const FORMATIONS = ['2-2-1', '1-3-1', '2-1-2', '1-2-1-1', '3-1-1', '1-2-2']
export const DEFAULT_FORMATION = '2-2-1'
export const SLOT_ROLE_LABEL = { goleiro: 'Goleiro', fixo: 'Fixo', ala: 'Ala', meio: 'Meia', pivo: 'Pivô' }

// Posições em relação ao próprio time: y 0 = linha do próprio gol, 100 = meio-campo.
export function formationSlots(f) {
  const lines = (FORMATIONS.includes(f) ? f : DEFAULT_FORMATION).split('-').map(Number)
  const out = [{ slot: 0, x: 50, y: 14, role: 'goleiro' }]
  const L = lines.length
  const YS = { 1: [60], 2: [40, 80], 3: [36, 60, 84], 4: [32, 50, 66, 88] }[L] || lines.map((_, i) => 32 + (i * 56) / (L - 1))
  let s = 1
  lines.forEach((n, li) => {
    const y = YS[li]
    const xs = n === 1 ? [50] : n === 2 ? [27, 73] : n === 3 ? [15, 50, 85] : Array.from({ length: n }, (_, i) => 10 + (80 * i) / (n - 1))
    xs.forEach((x, i) => {
      let role
      if (n === 1) role = li === 0 ? 'fixo' : li === L - 1 ? 'pivo' : 'meio'
      else if (n === 3) role = i === 1 ? (li === 0 ? 'fixo' : li === L - 1 ? 'pivo' : 'meio') : 'ala'
      else role = li === 0 ? 'fixo' : li === L - 1 ? 'pivo' : 'ala'
      out.push({ slot: s++, x, y, role })
    })
  })
  return out
}

const tkey = (e) => (e.period || 1) * 100000 + (e.second || 0)
export const byTime = (a, b) => tkey(a) - tkey(b) || String(a.created_at || '').localeCompare(String(b.created_at || ''))
const r1 = (v) => Math.round(v * 10) / 10

// Lê os lances da partida em ordem e devolve: quem está em campo, quem entrou e saiu, notas e placar.
export function matchLive(m, matchPlayers, events, nota) {
  const W = { ...NOTA_PADRAO, ...(nota || {}) }
  const sides = [m.home_team_id, m.away_team_id]
  const other = (tid) => (tid === sides[0] ? sides[1] : sides[0])
  const mps = matchPlayers.filter((r) => r.match_id === m.id)
  const evs = events.filter((e) => e.match_id === m.id).sort(byTime)
  const T = {}
  for (const tid of sides) {
    const f = tid === m.home_team_id ? m.home_formation : m.away_formation
    T[tid] = { tid, formation: FORMATIONS.includes(f) ? f : DEFAULT_FORMATION, field: new Map(), hasLineup: false, subs: [] }
  }
  const P = new Map()
  const get = (pid, team) => {
    if (!P.has(pid)) P.set(pid, { pid, team, started: false, slot: null, on: false, gk: false, ins: [], outs: [], counts: {}, conceded: 0, listed: false })
    const p = P.get(pid)
    if (!p.team && team) p.team = team
    return p
  }
  for (const r of mps) {
    if (!T[r.team_id]) continue
    const p = get(r.player_id, r.team_id)
    p.listed = true
    if (r.slot != null) {
      T[r.team_id].hasLineup = true
      T[r.team_id].field.set(r.slot, r.player_id)
      Object.assign(p, { started: true, on: true, slot: r.slot, gk: r.slot === 0 })
    }
  }
  const score = { [sides[0]]: 0, [sides[1]]: 0 }
  for (const e of evs) {
    if (e.type === 'sub') {
      const t = T[e.team_id]
      if (!t) continue
      t.subs.push(e)
      let slot = null
      for (const [s, pid] of t.field) if (pid === e.player_id) slot = s
      if (e.player_id) { const o = get(e.player_id, e.team_id); o.outs.push(e); o.on = false; if (slot != null) o.slot = slot }
      if (e.assist_player_id) {
        const i = get(e.assist_player_id, e.team_id); i.ins.push(e); i.on = true
        if (slot != null) { t.field.set(slot, e.assist_player_id); i.slot = slot; if (slot === 0) i.gk = true }
      } else if (slot != null) t.field.delete(slot)
      continue
    }
    if (e.type === 'gol' || e.type === 'gol_contra') {
      if (score[e.team_id] != null) score[e.team_id]++
      const conc = other(e.team_id)
      const gk = T[conc]?.field.get(0)
      if (gk) get(gk, conc).conceded++
    }
    if (e.player_id) {
      const team = e.type === 'gol_contra' ? other(e.team_id) : e.team_id
      const p = get(e.player_id, team)
      p.counts[e.type] = (p.counts[e.type] || 0) + 1
    }
    if (e.type === 'gol' && e.assist_player_id) {
      const a = get(e.assist_player_id, e.team_id)
      a.counts.assist = (a.counts.assist || 0) + 1
    }
  }

  const done = m.status === 'encerrado'
  let winner = null
  if (done) {
    if (score[sides[0]] !== score[sides[1]]) winner = score[sides[0]] > score[sides[1]] ? sides[0] : sides[1]
    else if (m.winner_team_id) winner = m.winner_team_id
  }
  const started = done || m.status === 'ao_vivo' || m.status === 'intervalo'
  const ratings = new Map()
  for (const p of P.values()) {
    p.played = p.started || p.ins.length > 0 || Object.keys(p.counts).length > 0 || p.conceded > 0
    if (!started || !p.played) continue
    const parts = []
    const add = (key, label, n, w) => { if (n && w) parts.push({ key, label, n, w, pts: n * w }) }
    for (const [k, label] of NOTA_CAMPOS) {
      if (k.startsWith('gk_') || k === 'vitoria' || k === 'derrota') continue
      add(k, label, p.counts[k] || 0, W[k])
    }
    if (p.gk) add('gk_gol_sofrido', 'Gol sofrido', p.conceded, W.gk_gol_sofrido)
    if (done && p.gk && p.conceded === 0) add('gk_sem_sofrer', 'Terminou sem sofrer gol', 1, W.gk_sem_sofrer)
    if (done && winner && p.team) add(winner === p.team ? 'vitoria' : 'derrota', winner === p.team ? 'Vitória do time' : 'Derrota do time', 1, W[winner === p.team ? 'vitoria' : 'derrota'])
    const raw = Number(W.base) + parts.reduce((s, x) => s + x.pts, 0)
    const value = r1(Math.min(Number(W.max), Math.max(Number(W.min), raw)))
    const limit = raw > Number(W.max) ? 'máximo' : raw < Number(W.min) ? 'mínimo' : null
    p.rating = value
    ratings.set(p.pid, { value, parts, base: Number(W.base), limit })
  }
  const avg = {}
  for (const tid of sides) {
    const list = [...P.values()].filter((p) => p.team === tid && p.rating != null)
    avg[tid] = list.length ? Math.round((list.reduce((s, p) => s + p.rating, 0) / list.length) * 100) / 100 : null
  }
  const played = new Set([...P.values()].filter((p) => p.played).map((p) => p.pid))
  return { teams: T, players: P, ratings, avg, played, score, started, done }
}

// Contagem por time para a aba de estatísticas.
export const STAT_ROWS = [
  ['gols', 'Gols'],
  ['finalizacoes', 'Finalizações'],
  ['no_gol', 'Finalizações no gol'],
  ['drible', 'Dribles'],
  ['desarme', 'Desarmes'],
  ['defesa', 'Defesas do goleiro'],
  ['amarelo', 'Cartões amarelos'],
  ['vermelho', 'Cartões vermelhos'],
  ['sub', 'Substituições']
]
export function matchStats(m, events) {
  const sides = [m.home_team_id, m.away_team_id]
  const z = () => ({ gols: 0, finalizacoes: 0, no_gol: 0, drible: 0, desarme: 0, defesa: 0, amarelo: 0, vermelho: 0, sub: 0 })
  const s = { [sides[0]]: z(), [sides[1]]: z() }
  for (const e of events) {
    if (e.match_id !== m.id) continue
    const t = s[e.team_id]
    if (!t) continue
    if (e.type === 'gol' || e.type === 'gol_contra') t.gols++
    if (e.type === 'gol' || e.type === 'chute_gol') { t.finalizacoes++; t.no_gol++ }
    if (e.type === 'chute_fora') t.finalizacoes++
    if (e.type === 'drible') t.drible++
    if (e.type === 'desarme') t.desarme++
    if (e.type === 'defesa' || e.type === 'penalti_defendido') t.defesa++
    if (e.type === 'amarelo') t.amarelo++
    if (e.type === 'vermelho') t.vermelho++
    if (e.type === 'sub') t.sub++
  }
  return s
}

// Cores da nota (base 6): vermelho, laranja, amarelo, verde, azul-piscina, azul.
export function notaColor(v) {
  if (v == null) return '#3A4672'
  return v >= 9 ? '#2563EB' : v >= 8 ? '#0E9AB5' : v >= 7 ? '#16A34A' : v >= 6 ? '#C99406' : v >= 5 ? '#E2620F' : '#DC2626'
}
export const fmtNota = (v, d = 1) => (v == null ? '–' : Number(v).toFixed(d))
