const TZ = 'America/Maceio'

export function fmtDate(iso, opts = { day: '2-digit', month: 'short' }) {
  if (!iso) return 'Data a definir'
  return new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, ...opts }).format(new Date(iso)).replace('.', '')
}
export function fmtTime(iso) {
  if (!iso) return '--:--'
  return new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
}
export function fmtDateTime(iso) {
  if (!iso) return 'Data e horário a definir'
  return `${fmtDate(iso, { weekday: 'short', day: '2-digit', month: 'short' })} · ${fmtTime(iso)}`
}
export function dayKey(iso) {
  if (!iso) return 'sem-data'
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso))
}
export function dayLabel(key) {
  if (key === 'sem-data') return 'Data a definir'
  const [y, m, d] = key.split('-').map(Number)
  return new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d)))
}
// valor para <input type="datetime-local"> no fuso de Maceió (UTC-3, sem horário de verão)
export function toLocalInput(iso) {
  if (!iso) return ''
  const d = new Date(Date.parse(iso) - 3 * 3600 * 1000)
  return d.toISOString().slice(0, 16)
}
export function fromLocalInput(v) {
  if (!v) return null
  return new Date(Date.parse(v + ':00Z') + 3 * 3600 * 1000).toISOString()
}
export function initials(name = '') {
  const p = name.trim().split(/\s+/)
  return ((p[0]?.[0] || '') + (p.length > 1 ? p[p.length - 1][0] : (p[0]?.[1] || ''))).toUpperCase()
}
export function contrastText(hex = '#000000') {
  const h = hex.replace('#', '')
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16)
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255
  return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? '#05091C' : '#FFFFFF'
}
export function plural(n, s, p) { return `${n} ${n === 1 ? s : p}` }
export function youtubeId(url = '') {
  const m = url.match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([\w-]{11})/)
  return m ? m[1] : null
}
