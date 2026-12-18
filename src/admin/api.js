import { useCallback } from 'react'
import { MOCK, pkOf, publicUrl, supabase, uuid } from '../lib/supabase'
import { useData } from '../lib/store'

const match = (q, table, row) => pkOf(table).reduce((acc, k) => acc.eq(k, row[k]), q)

export function useApi() {
  const { local, offset } = useData()

  const insert = useCallback(async (table, row) => {
    if (MOCK) { local(table, 'INSERT', row); return { data: row } }
    const { data, error } = await supabase.from(table).insert(row).select().single()
    if (!error && data) local(table, 'INSERT', data)
    return { data, error }
  }, [local])

  const update = useCallback(async (table, key, patch) => {
    if (MOCK) { local(table, 'UPDATE', { ...key, ...patch }); return {} }
    const { data, error } = await match(supabase.from(table).update(patch), table, key).select().single()
    if (!error && data) local(table, 'UPDATE', data)
    return { data, error }
  }, [local])

  const upsert = useCallback(async (table, rows) => {
    const list = Array.isArray(rows) ? rows : [rows]
    if (MOCK) { list.forEach((r) => local(table, 'INSERT', r)); return {} }
    const { data, error } = await supabase.from(table).upsert(list).select()
    if (!error && data) data.forEach((r) => local(table, 'INSERT', r))
    return { data, error }
  }, [local])

  const remove = useCallback(async (table, key) => {
    if (MOCK) { local(table, 'DELETE', key, key); return {} }
    const { error } = await match(supabase.from(table).delete(), table, key)
    if (!error) local(table, 'DELETE', key, key)
    return { error }
  }, [local])

  const serverIso = useCallback(() => new Date(Date.now() + offset).toISOString(), [offset])

  return { insert, update, upsert, remove, serverIso, uuid }
}

// Reduz a foto no próprio celular antes de enviar (site fica leve).
async function shrink(file, max = 1000) {
  if (!file.type.startsWith('image/') || file.type === 'image/svg+xml' || file.type === 'image/gif') return file
  const bmp = await createImageBitmap(file).catch(() => null)
  if (!bmp) return file
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale)
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height)
  const keepAlpha = file.type === 'image/png'
  const blob = await new Promise((r) => c.toBlob(r, keepAlpha ? 'image/png' : 'image/webp', 0.85))
  return blob || file
}

export async function uploadImage(file, folder, max) {
  if (MOCK) return { url: URL.createObjectURL(file) }
  const blob = await shrink(file, max)
  const ext = blob.type === 'image/png' ? 'png' : blob.type === 'image/webp' ? 'webp' : (file.name.split('.').pop() || 'bin')
  const path = `${folder}/${uuid()}.${ext}`
  const { error } = await supabase.storage.from('midia').upload(path, blob, { contentType: blob.type || file.type, cacheControl: '31536000' })
  if (error) return { error }
  return { url: publicUrl(path) }
}
