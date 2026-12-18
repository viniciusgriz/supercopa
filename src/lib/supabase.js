import { createClient } from '@supabase/supabase-js'

export const SUPABASE_URL = 'https://zjoagfhxpafktveayyyg.supabase.co'
export const SUPABASE_KEY = 'sb_publishable_560QBfIqLBFXDtqPo2jNjw_Yndbf2hb'

// Modo de teste local (sem internet): ?mock=1 carrega um retrato dos dados.
export const MOCK = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('mock')

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: 'supercopa-auth' },
  realtime: { params: { eventsPerSecond: 20 } }
})

export const TABLES = [
  'editions', 'teams', 'players', 'rosters', 'matches', 'events', 'match_players',
  'selections', 'selection_players', 'sponsors', 'awards', 'award_candidates', 'news', 'media', 'settings'
]

export const PK = {
  match_players: ['match_id', 'player_id'],
  selection_players: ['selection_id', 'player_id'],
  award_candidates: ['award_id', 'player_id'],
  settings: ['key']
}
export const pkOf = (table) => PK[table] || ['id']
export const sameRow = (table, a, b) => pkOf(table).every((k) => a?.[k] === b?.[k])

export function uuid() {
  if (crypto?.randomUUID) return crypto.randomUUID()
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
  })
}

export function publicUrl(path) {
  return supabase.storage.from('midia').getPublicUrl(path).data.publicUrl
}
