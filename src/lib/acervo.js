// Acervo histórico: junta os números de todas as edições (arquivo das antigas + súmulas da edição atual)
// num cadastro único por jogador, usando a lista de apelidos do painel (settings.acervo_alias).

export const norm = (s) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()
export const slug = (s) => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export function makeCanon(alias = {}) {
  const map = new Map(Object.entries(alias).map(([k, v]) => [norm(k), v]))
  return (name) => {
    const n = (name || '').trim()
    return map.get(norm(n)) || n
  }
}

export const AWARD_KEYS = { 'Melhor jogador': 'mvp', Artilheiro: 'art', 'Melhor goleiro': 'gol', 'Revelação': 'rev', 'Puskás': 'pus', 'Melhor da final': 'fin' }

export function edTitle(e) {
  return (e.subtitle || e.name || '').replace(/ \d{4}$/, '')
}

export function buildAcervo({ editions = [], settings = {}, players = [], current, currentStats = [], currentTeams = [] }) {
  const canon = makeCanon(settings.acervo_alias || {})
  const recs = new Map()
  const get = (rawName) => {
    const name = canon(rawName)
    const key = norm(name)
    if (!recs.has(key)) recs.set(key, { key, name, slug: slug(name), G: 0, A: 0, titles: [], awards: [], eds: new Map(), aka: new Set() })
    const r = recs.get(key)
    if (norm(rawName) !== key) r.aka.add(rawName)
    return r
  }
  const edEntry = (r, e) => {
    if (!r.eds.has(e.id)) r.eds.set(e.id, { e, team: '', G: 0, A: 0, awards: [], champion: false })
    return r.eds.get(e.id)
  }
  const archived = editions.filter((e) => e.archive).sort((a, b) => (a.number || 0) - (b.number || 0))
  for (const e of archived) {
    const a = e.archive
    for (const [n, t, v, flag] of a.scorers || []) { const r = get(n); const x = edEntry(r, e); x.G += v; r.G += v; if (t) x.team = t; if (flag === 'parcial') x.partial = true }
    for (const [n, t, v] of a.assists || []) { const r = get(n); const x = edEntry(r, e); x.A += v; r.A += v; if (t && !x.team) x.team = t }
    // Lances jogo a jogo (só para mostrar; os totais vêm da artilharia e das assistências oficiais).
    for (const m of a.matches || []) {
      for (const ev of m.events || []) {
        const mine = ev.side === 'h' ? m.home : m.away
        const opp = ev.side === 'h' ? m.away : m.home
        const add = (name, k, n) => {
          const r = get(name); const x = edEntry(r, e)
          if (!x.team) x.team = mine
          x.log = x.log || []
          let l = x.log.find((y) => y.m === m)
          if (!l) { l = { m, opp, G: 0, A: 0, Y: 0, R: 0 }; x.log.push(l) }
          l[k] += n
        }
        if (ev.t === 'gol') { add(ev.p, 'G', ev.n || 1); if (ev.ast) add(ev.ast, 'A', 1) } else add(ev.p, ev.t === 'amarelo' ? 'Y' : 'R', 1)
      }
    }
    for (const w of a.awards || []) {
      if (w.hidden || w.label === 'Campeão') continue
      const r = get(w.name); const x = edEntry(r, e)
      x.awards.push(w.label); r.awards.push({ label: w.label, e, detail: w.detail })
    }
    for (const n of a.champion_players || []) {
      const r = get(n); const x = edEntry(r, e); x.champion = true; r.titles.push(e)
      if (!x.team) x.team = e.champion_name
    }
    // Campeões confirmados um a um (sem o elenco completo).
    for (const n of a.champions_known || []) {
      const r = get(n); const x = edEntry(r, e)
      if (!x.team) x.team = e.champion_name
      if (!x.champion) { x.champion = true; r.titles.push(e) }
    }
    // Sem elenco campeão cadastrado: conta o título de quem marcou ou deu assistência pelo campeão.
    if (!a.champion_players?.length && e.champion_name) {
      const ck = norm(e.champion_name)
      for (const [n, t] of [...(a.scorers || []), ...(a.assists || [])]) {
        if (!t || norm(t) !== ck) continue
        const r = get(n); const x = edEntry(r, e)
        if (!x.champion) { x.champion = true; r.titles.push(e) }
      }
    }
  }
  // edição atual, direto das súmulas
  if (current) {
    const teamById = new Map(currentTeams.map((t) => [t.id, t]))
    for (const s of currentStats) {
      if (!s.G && !s.A && !s.motm) continue
      const r = get(s.player.name); const x = edEntry(r, current)
      x.G += s.G; x.A += s.A; r.G += s.G; r.A += s.A; x.team = teamById.get(s.roster?.team_id)?.name || x.team; x.live = true
    }
  }
  const byName = new Map(players.map((p) => [norm(canon(p.name)), p]))
  const sel = settings.selecao_historica?.players || []
  for (const p of sel) {
    const r = get(p.name); r.selecao = p
    const b = p.base
    if (!b) continue
    // Totais até a edição b.upTo, publicados nos cards: o que não está detalhado por edição vira um bloco "sem divisão".
    r.base = b
    const early = [...r.eds.values()].filter((x) => (x.e.number || 0) <= b.upTo)
    if (b.G != null) {
      const known = early.reduce((n, x) => n + x.G, 0)
      const missing = archived.filter((e) => e.number <= b.upTo && e.archive.coverage === 'parcial' && !early.some((x) => x.e.id === e.id && x.G && !x.partial)).map((e) => e.number)
      const rest = b.G - known
      if (rest > 0) {
        r.G += rest
        r.rest = { G: rest, eds: missing, upTo: b.upTo }
      }
    }
  }
  const list = [...recs.values()].map((r) => {
    const count = (label) => r.awards.filter((w) => w.label === label).length
    const later = [...r.eds.values()].filter((x) => r.base && (x.e.number || 0) > r.base.upTo)
    const T = r.base?.T != null ? Math.max(r.base.T, r.titles.filter((e) => e.number <= r.base.upTo).length) + r.titles.filter((e) => e.number > r.base.upTo).length : r.titles.length
    const history = [...r.eds.values()].sort((a, b) => (b.e.number || 0) - (a.e.number || 0))
    if (r.rest) history.push({ e: null, rest: r.rest, G: r.rest.G, A: 0, awards: [], champion: false })
    return {
      ...r,
      GA: r.G + r.A,
      T,
      mvp: count('Melhor jogador'), art: count('Artilheiro'), golAward: count('Melhor goleiro'),
      edCount: r.base ? r.base.eds + later.length : r.eds.size,
      edKnown: !!r.base,
      player: byName.get(r.key) || null,
      history,
    }
  })
  const complete = archived.filter((e) => e.archive.coverage !== 'parcial')
  const partial = archived.filter((e) => e.archive.coverage === 'parcial')
  const titleEds = archived.filter((e) => e.archive.champion_players?.length)
  const titleEdsPartial = archived.filter((e) => !e.archive.champion_players?.length && list.some((r) => r.eds.get(e.id)?.champion))
  return { titleEdsPartial, list, canon, byKey: new Map(list.map((r) => [r.key, r])), bySlug: new Map(list.map((r) => [r.slug, r])), archived, complete, partial, titleEds }
}

export function rankBy(list, k) {
  const rows = list.filter((r) => r[k] > 0).sort((a, b) => b[k] - a[k] || b.GA - a.GA || a.name.localeCompare(b.name))
  let pos = 0, last = null
  return rows.map((r, i) => { if (r[k] !== last) { pos = i + 1; last = r[k] } return { ...r, pos, value: r[k] } })
}
