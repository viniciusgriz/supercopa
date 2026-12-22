import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { MOCK, TABLES, pkOf, sameRow, supabase } from './supabase'
import { liveByMatch, playerStats, standings } from './compute'

const Ctx = createContext(null)
const empty = Object.fromEntries(TABLES.map((t) => [t, []]))

async function fetchAll(table) {
  const out = []
  const size = 1000
  for (let from = 0; ; from += size) {
    const { data, error } = await supabase.from(table).select('*').range(from, from + size - 1)
    if (error) throw error
    out.push(...data)
    if (data.length < size) break
  }
  return out
}

function applyChange(prev, table, type, row, old) {
  const list = prev[table] || []
  let next
  if (type === 'DELETE') next = list.filter((r) => !sameRow(table, r, old || row))
  else {
    const i = list.findIndex((r) => sameRow(table, r, row))
    next = i >= 0 ? list.map((r, j) => (j === i ? { ...r, ...row } : r)) : [...list, row]
  }
  return { ...prev, [table]: next }
}

export function DataProvider({ children }) {
  const [raw, setData] = useState(empty)
  const [arquivo, setArquivo] = useState(null) // acervo histórico (public/acervo.json)
  useEffect(() => { fetch('./acervo.json').then((r) => (r.ok ? r.json() : null)).then(setArquivo).catch(() => {}) }, [])
  // as edições antigas vêm do arquivo do acervo; o banco guarda a edição em andamento
  const data = useMemo(() => {
    if (!arquivo) return raw
    const nums = new Set(arquivo.editions.map((e) => e.number))
    return { ...raw, editions: [...raw.editions.filter((e) => e.is_current || !nums.has(e.number)), ...arquivo.editions] }
  }, [raw, arquivo])
  const [status, setStatus] = useState('loading') // loading | ready | error
  const [offset, setOffset] = useState(0) // servidor - aparelho, em ms
  const [online, setOnline] = useState(true)
  const loadingRef = useRef(false)

  const load = useCallback(async () => {
    if (loadingRef.current) return
    loadingRef.current = true
    try {
      if (MOCK) {
        const res = await fetch('./mock.json')
        const json = await res.json()
        setData({ ...empty, ...json })
      } else {
        const results = await Promise.all(TABLES.map(fetchAll))
        setData(Object.fromEntries(TABLES.map((t, i) => [t, results[i]])))
      }
      setStatus('ready')
    } catch (e) {
      console.error(e)
      setStatus((s) => (s === 'ready' ? s : 'error'))
    } finally {
      loadingRef.current = false
    }
  }, [])

  // relógio do servidor: todos os aparelhos contam o mesmo cronômetro
  const syncClock = useCallback(async () => {
    if (MOCK) return
    try {
      const t0 = Date.now()
      const { data: srv, error } = await supabase.rpc('server_now')
      const t1 = Date.now()
      if (!error && srv) setOffset(Date.parse(srv) - (t0 + t1) / 2)
    } catch { /* fica com o relógio do aparelho */ }
  }, [])

  useEffect(() => {
    load(); syncClock()
    if (MOCK) return
    const ch = supabase.channel('supercopa-ao-vivo')
    ch.on('postgres_changes', { event: '*', schema: 'public' }, (p) => {
      if (!TABLES.includes(p.table)) return
      setData((prev) => applyChange(prev, p.table, p.eventType, p.new, p.old))
    })
    ch.subscribe((s) => {
      setOnline(s === 'SUBSCRIBED')
      if (s === 'SUBSCRIBED') load()
    })
    const onVis = () => { if (document.visibilityState === 'visible') { load(); syncClock() } }
    document.addEventListener('visibilitychange', onVis)
    const t = setInterval(() => { load(); syncClock() }, 90000)
    return () => { supabase.removeChannel(ch); document.removeEventListener('visibilitychange', onVis); clearInterval(t) }
  }, [load, syncClock])

  // usado pelo painel no modo de teste e para refletir na hora o que o próprio admin gravou
  const local = useCallback((table, type, row, old) => setData((prev) => applyChange(prev, table, type, row, old)), [])

  const current = useMemo(() => {
    const eds = data.editions
    return eds.find((e) => e.is_current) || [...eds].sort((a, b) => b.year - a.year)[0] || null
  }, [data.editions])

  const settings = useMemo(() => {
    const st = Object.fromEntries(data.settings.map((s) => [s.key, s.value]))
    if (arquivo) {
      st.selecao_historica = arquivo.selecao
      st.acervo_alias = { ...arquivo.alias, ...(st.acervo_alias_painel || {}) }
    }
    return st
  }, [data.settings, arquivo])

  const value = useMemo(() => ({ data, status, offset, online, current, settings, reload: load, local }), [data, status, offset, online, current, settings, load, local])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useData = () => useContext(Ctx)

// relógio que avança a cada segundo, já corrigido pelo horário do servidor
export function useServerNow(active = true) {
  const { offset } = useData()
  const [now, setNow] = useState(() => Date.now() + offset)
  useEffect(() => {
    setNow(Date.now() + offset)
    if (!active) return
    const t = setInterval(() => setNow(Date.now() + offset), 500)
    return () => clearInterval(t)
  }, [offset, active])
  return now
}

// Tudo de uma edição, já calculado.
export function useEdition(editionId) {
  const { data, current, settings } = useData()
  const id = editionId || current?.id
  const nota = settings?.nota
  return useMemo(() => {
    const edition = data.editions.find((e) => e.id === id) || null
    if (!edition) return { edition: null, teams: [], matches: [], events: [], matchPlayers: [], rosters: [], table: [], stats: [], lives: new Map(), teamById: new Map(), playerById: new Map() }
    const teams = data.teams.filter((t) => t.edition_id === id).sort((a, b) => (a.sort || 0) - (b.sort || 0))
    const matches = data.matches.filter((m) => m.edition_id === id)
    const matchIds = new Set(matches.map((m) => m.id))
    const events = data.events.filter((e) => matchIds.has(e.match_id))
    const matchPlayers = data.match_players.filter((mp) => matchIds.has(mp.match_id))
    const rosters = data.rosters.filter((r) => r.edition_id === id)
    const table = standings({ teams, matches, events, tiebreakers: edition.tiebreakers })
    const lives = liveByMatch(matches, matchPlayers, events, nota)
    const stats = playerStats({ editionId: id, players: data.players, rosters, matches, events, matchPlayers, lives })
    const teamById = new Map(teams.map((t) => [t.id, t]))
    const playerById = new Map(data.players.map((p) => [p.id, p]))
    return { edition, teams, matches, events, matchPlayers, rosters, table, stats, lives, teamById, playerById }
  }, [data, id, nota])
}

export { pkOf }
