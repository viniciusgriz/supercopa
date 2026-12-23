import { EV } from '../lib/live'
import { useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { MOCK, supabase } from '../lib/supabase'
import { useData, useEdition } from '../lib/store'
import { ALL_CRITERIA, criteriaLabel, matchOrder, PHASE_LABEL, ROLE_LABEL } from '../lib/compute'
import { fmtDateTime, fromLocalInput, toLocalInput, youtubeId } from '../lib/format'
import { Avatar, Card, Crest, teamLabel } from '../components/ui'
import { useVideos } from '../pages/TV'
import Pitch from '../components/Pitch'
import { useApi } from './api'
import { Confirm, Field, ImageField, PhotoFramer, Sheet, useToast } from './kit'

function useSave() {
  const toast = useToast()
  return async (promise, ok = 'Salvo') => {
    const r = await promise
    if (r?.error) { toast('Erro: ' + r.error.message, 'erro'); return false }
    toast(ok); return true
  }
}
const H = ({ children, action }) => <div className="flex items-center justify-between mb-3"><h2 className="font-display font-black italic uppercase text-white text-lg">{children}</h2>{action}</div>

// ---------------- equipes ----------------
export function TeamsEditor() {
  const ed = useEdition()
  const [edit, setEdit] = useState(null)
  return (
    <div>
      <H>Equipes</H>
      <div className="grid grid-cols-2 gap-2">
        {ed.teams.map((t) => <button key={t.id} onClick={() => setEdit(t)} className="bg-card border border-line rounded-xl p-3 flex items-center gap-2 text-left"><Crest team={t} size={36} /><span className="text-white text-sm">{t.name}</span></button>)}
      </div>
      <p className="text-xs text-prata/50 mt-3">Envie o escudo oficial em PNG com fundo transparente. Sem escudo, o site mostra a sigla nas cores do time.</p>
      {edit && <TeamSheet team={edit} ed={ed} onClose={() => setEdit(null)} />}
    </div>
  )
}

function TeamSheet({ team, ed, onClose }) {
  const api = useApi(); const save = useSave()
  const [f, setF] = useState({ ...team })
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e?.target ? e.target.value : e }))
  const roster = ed.rosters.filter((r) => r.team_id === team.id)
  const captain = roster.find((r) => r.is_captain)?.player_id || ''
  const go = async () => {
    const ok = await save(api.update('teams', { id: team.id }, { name: f.name, short_name: f.short_name.toUpperCase().slice(0, 4), group_label: f.group_label || null, color_primary: f.color_primary, color_secondary: f.color_secondary, crest_url: f.crest_url, kit_url: f.kit_url, photo_url: f.photo_url }))
    if (ok) onClose()
  }
  const setCaptain = async (pid) => {
    for (const r of roster) if (r.is_captain !== (r.player_id === pid)) await api.update('rosters', { id: r.id }, { is_captain: r.player_id === pid })
  }
  return (
    <Sheet open onClose={onClose} title={team.name}>
      <div className="space-y-3">
        <ImageField label="Escudo" value={f.crest_url} onChange={set('crest_url')} folder="escudos" max={400} />
        <div className="grid grid-cols-3 gap-2">
          <Field label="Nome" className="col-span-2"><input value={f.name} onChange={set('name')} /></Field>
          <Field label="Sigla"><input value={f.short_name} onChange={set('short_name')} maxLength={4} /></Field>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Field label="Grupo"><input value={f.group_label || ''} onChange={set('group_label')} /></Field>
          <Field label="Cor 1"><input type="color" className="h-11 p-1" value={f.color_primary} onChange={set('color_primary')} /></Field>
          <Field label="Cor 2"><input type="color" className="h-11 p-1" value={f.color_secondary} onChange={set('color_secondary')} /></Field>
        </div>
        <Field label="Capitão"><select value={captain} onChange={(e) => setCaptain(e.target.value)}><option value="">Sem capitão</option>{roster.map((r) => <option key={r.player_id} value={r.player_id}>{ed.playerById.get(r.player_id)?.name}</option>)}</select></Field>
        <ImageField label="Foto do uniforme" value={f.kit_url} onChange={set('kit_url')} folder="uniformes" />
        <ImageField label="Foto coletiva" value={f.photo_url} onChange={set('photo_url')} folder="times" max={1600} />
        <button className="btn-primary w-full" onClick={go}>Salvar equipe</button>
      </div>
    </Sheet>
  )
}

// ---------------- jogadores ----------------
export function PlayersEditor() {
  const ed = useEdition()
  const [q, setQ] = useState('')
  const [edit, setEdit] = useState(null)
  const list = ed.rosters.map((r) => ({ r, p: ed.playerById.get(r.player_id) })).filter((x) => x.p && x.p.name.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (a.r.team_id || '').localeCompare(b.r.team_id || '') || a.r.is_gk - b.r.is_gk || a.p.name.localeCompare(b.p.name))
  return (
    <div>
      <H action={<button className="btn-primary py-2" onClick={() => setEdit({})}><Plus size={16} />Novo</button>}>Jogadores</H>
      <input placeholder="Buscar" value={q} onChange={(e) => setQ(e.target.value)} className="mb-3" />
      {ed.teams.map((t) => {
        const ps = list.filter((x) => x.r.team_id === t.id)
        if (!ps.length) return null
        return (
          <div key={t.id} className="mb-4">
            <p className="text-xs uppercase tracking-widest text-prata/60 mb-1 flex items-center gap-1.5"><Crest team={t} size={14} />{t.name} · {ps.length}</p>
            <Card className="divide-y divide-line/70">
              {ps.map(({ p, r }) => (
                <button key={p.id} onClick={() => setEdit({ p, r })} className="w-full flex items-center gap-3 px-3 py-2 text-left">
                  <Avatar player={p} size={32} /><span className="flex-1 text-white text-sm">{p.name}</span>
                  <span className="text-xs text-prata/60">{r.number != null ? `#${r.number} ` : ''}{r.is_gk ? 'GK' : ''}{r.is_captain ? ' · C' : ''}</span>
                </button>
              ))}
            </Card>
          </div>
        )
      })}
      {edit && <PlayerSheet {...edit} ed={ed} onClose={() => setEdit(null)} />}
    </div>
  )
}

function PlayerSheet({ p, r, ed, onClose }) {
  const api = useApi(); const save = useSave()
  const [ask, setAsk] = useState(false)
  const [f, setF] = useState({ name: p?.name || '', full_name: p?.full_name || '', photo_url: p?.photo_url || null, photo_pos: p?.photo_pos || '', foot: p?.foot || '', team_id: r?.team_id || ed.teams[0]?.id, number: r?.number ?? '', position: r?.position || '', is_gk: r?.is_gk || false, is_captain: r?.is_captain || false })
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e?.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e }))
  const go = async () => {
    if (!f.name.trim()) return
    const pid = p?.id || api.uuid()
    const prow = { name: f.name.trim(), full_name: f.full_name || null, photo_url: f.photo_url, photo_pos: f.photo_url ? (f.photo_pos || null) : null, foot: f.foot || null, position: f.is_gk ? 'goleiro' : (f.position || null) }
    const res = p ? await api.update('players', { id: pid }, prow) : await api.insert('players', { id: pid, ...prow })
    if (res.error) return save(res)
    const rrow = { team_id: f.team_id, number: f.number === '' ? null : Number(f.number), position: f.is_gk ? 'goleiro' : (f.position || null), is_gk: f.is_gk, is_captain: f.is_captain }
    const ok = await save(r ? api.update('rosters', { id: r.id }, rrow) : api.insert('rosters', { id: api.uuid(), edition_id: ed.edition.id, player_id: pid, ...rrow }), 'Jogador salvo')
    if (ok) onClose()
  }
  const drop = async () => { const ok = await save(api.remove('rosters', { id: r.id }), 'Jogador retirado da edição'); if (ok) onClose() }
  return (
    <Sheet open onClose={onClose} title={p ? p.name : 'Novo jogador'}>
      <div className="space-y-3">
        <ImageField label="Foto (real, de rosto)" value={f.photo_url} onChange={(u) => setF((x) => ({ ...x, photo_url: u, photo_pos: '' }))} folder="jogadores" max={600} round />
        {f.photo_url && <PhotoFramer src={f.photo_url} value={f.photo_pos} onChange={(v) => setF((x) => ({ ...x, photo_pos: v }))} />}
        <Field label="Nome ou apelido no site"><input value={f.name} onChange={set('name')} /></Field>
        <Field label="Nome completo (opcional)"><input value={f.full_name} onChange={set('full_name')} /></Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Equipe"><select value={f.team_id} onChange={set('team_id')}>{ed.teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></Field>
          <Field label="Número"><input type="number" value={f.number} onChange={set('number')} /></Field>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Posição"><select value={f.position} onChange={set('position')} disabled={f.is_gk}><option value="">—</option>{Object.entries(ROLE_LABEL).filter(([k]) => k !== 'reserva' && k !== 'goleiro').map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          <Field label="Pé dominante"><select value={f.foot} onChange={set('foot')}><option value="">Não informado</option><option value="direito">Direito</option><option value="esquerdo">Esquerdo</option><option value="ambos">Ambos</option></select></Field>
        </div>
        <label className="flex items-center gap-2 text-sm text-white"><input type="checkbox" className="w-5 h-5" checked={f.is_gk} onChange={set('is_gk')} />Goleiro</label>
        <label className="flex items-center gap-2 text-sm text-white"><input type="checkbox" className="w-5 h-5" checked={f.is_captain} onChange={set('is_captain')} />Capitão</label>
        <button className="btn-primary w-full" onClick={go}>Salvar</button>
        {r && <button className="btn-ghost w-full text-red-300" onClick={() => setAsk(true)}>Retirar desta edição</button>}
      </div>
      <Confirm open={ask} danger text="Retirar o jogador desta edição? O perfil e o histórico dele continuam." yes="Retirar" onNo={() => setAsk(false)} onYes={() => { setAsk(false); drop() }} />
    </Sheet>
  )
}

// ---------------- agenda ----------------
export function ScheduleEditor() {
  const ed = useEdition()
  const api = useApi(); const save = useSave()
  const [rows, setRows] = useState({})
  const ms = [...ed.matches].sort(matchOrder)
  const val = (m, k, def) => rows[m.id]?.[k] ?? def
  const set = (m, k, v) => setRows((p) => ({ ...p, [m.id]: { ...p[m.id], [k]: v } }))
  const go = async () => {
    for (const [id, r] of Object.entries(rows)) {
      const patch = {}
      if ('when' in r) patch.scheduled_at = fromLocalInput(r.when)
      if ('half' in r) patch.half_minutes = Number(r.half) || 10
      if ('round' in r) patch.round = r.round === '' ? null : Number(r.round)
      const ok = await save(api.update('matches', { id }, patch), 'Agenda salva')
      if (!ok) return
    }
    setRows({})
  }
  return (
    <div>
      <H action={<button className="btn-primary py-2" disabled={!Object.keys(rows).length} onClick={go}>Salvar</button>}>Agenda</H>
      <p className="text-sm text-prata/70 mb-3">Data, horário e duração de cada jogo. Os confrontos da fase de classificação podem ser trocados dentro de cada jogo (aba Dados do jogo).</p>
      <Card className="divide-y divide-line/70">
        {ms.map((m) => (
          <div key={m.id} className="p-3 space-y-2">
            <p className="text-sm text-white flex items-center gap-2">
              <span className="text-xs text-prata/60 w-14">{m.phase === 'grupos' ? `R${m.round ?? '-'}` : m.code}</span>
              <Crest team={ed.teamById.get(m.home_team_id)} size={18} />{ed.teamById.get(m.home_team_id)?.short_name || m.home_label}
              <span className="text-prata/50">×</span>
              {ed.teamById.get(m.away_team_id)?.short_name || m.away_label}<Crest team={ed.teamById.get(m.away_team_id)} size={18} />
            </p>
            <div className="grid grid-cols-[1fr_5rem_4rem] gap-2">
              <input type="datetime-local" value={val(m, 'when', toLocalInput(m.scheduled_at))} onChange={(e) => set(m, 'when', e.target.value)} />
              <input type="number" title="Minutos por tempo" value={val(m, 'half', m.half_minutes)} onChange={(e) => set(m, 'half', e.target.value)} />
              {m.phase === 'grupos' ? <input type="number" title="Rodada" value={val(m, 'round', m.round ?? '')} onChange={(e) => set(m, 'round', e.target.value)} /> : <span />}
            </div>
          </div>
        ))}
      </Card>
      <p className="text-xs text-prata/50 mt-2">Colunas: data e hora · minutos por tempo · rodada.</p>
    </div>
  )
}

// ---------------- seleção da rodada ----------------
export function SelectionsEditor() {
  const { data } = useData()
  const ed = useEdition()
  const api = useApi(); const save = useSave()
  const [edit, setEdit] = useState(null)
  const list = data.selections.filter((s) => s.edition_id === ed.edition?.id).sort((a, b) => (a.round || 0) - (b.round || 0))
  const create = async () => {
    const n = list.length + 1
    const row = { id: api.uuid(), edition_id: ed.edition.id, title: `Seleção da rodada ${n}`, round: n, published: false, created_at: new Date().toISOString() }
    if (await save(api.insert('selections', row), 'Seleção criada')) setEdit(row.id)
  }
  const sel = list.find((s) => s.id === edit)
  return (
    <div>
      <H action={<button className="btn-primary py-2" onClick={create}><Plus size={16} />Nova</button>}>Seleção da rodada</H>
      <div className="flex gap-2 flex-wrap mb-4">{list.map((s) => <button key={s.id} onClick={() => setEdit(s.id)} className={`px-3 py-2 rounded-xl border text-sm ${edit === s.id ? 'border-violeta text-white' : 'border-line text-prata'}`}>{s.title}{s.published ? ' ✓' : ''}</button>)}</div>
      {sel && <SelectionEditor sel={sel} ed={ed} />}
    </div>
  )
}

function SelectionEditor({ sel, ed }) {
  const { data } = useData()
  const api = useApi(); const save = useSave()
  const [title, setTitle] = useState(sel.title)
  useEffect(() => setTitle(sel.title), [sel.id, sel.title])
  const sps = data.selection_players.filter((x) => x.selection_id === sel.id)
  const [pick, setPick] = useState('')
  const [role, setRole] = useState('ala')
  const add = async () => {
    if (!pick || sps.length >= 6) return
    await save(api.insert('selection_players', { selection_id: sel.id, player_id: pick, role, sort: sps.length }), 'Jogador adicionado')
    setPick('')
  }
  const items = sps.map((s) => ({ player: ed.playerById.get(s.player_id), role: s.role, x: s.x, y: s.y })).filter((i) => i.player)
  const opts = ed.rosters.map((r) => ({ r, p: ed.playerById.get(r.player_id) })).filter((x) => x.p && !sps.some((s) => s.player_id === x.p.id)).sort((a, b) => a.p.name.localeCompare(b.p.name))
  return (
    <div className="space-y-3">
      <Field label="Título"><input value={title} onChange={(e) => setTitle(e.target.value)} onBlur={() => title !== sel.title && save(api.update('selections', { id: sel.id }, { title }))} /></Field>
      <div className="grid grid-cols-[1fr_8rem_auto] gap-2">
        <select value={pick} onChange={(e) => setPick(e.target.value)}><option value="">Escolher jogador</option>{opts.map(({ p, r }) => <option key={p.id} value={p.id}>{p.name} · {ed.teamById.get(r.team_id)?.short_name}</option>)}</select>
        <select value={role} onChange={(e) => setRole(e.target.value)}>{Object.entries(ROLE_LABEL).filter(([k]) => k !== 'reserva').map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <button className="btn-primary" disabled={!pick || sps.length >= 6} onClick={add}><Plus size={16} /></button>
      </div>
      <p className="text-xs text-prata/60">{sps.length}/6 · um goleiro e cinco de linha. Arraste no campo para posicionar.</p>
      <Pitch items={items} editable onMove={(pid, x, y) => api.update('selection_players', { selection_id: sel.id, player_id: pid }, { x, y })} />
      <div className="flex flex-wrap gap-2">{sps.map((s) => <button key={s.player_id} className="text-xs bg-ink border border-line rounded-full px-3 py-1.5 text-prata" onClick={() => api.remove('selection_players', { selection_id: sel.id, player_id: s.player_id })}>✕ {ed.playerById.get(s.player_id)?.name}</button>)}</div>
      <div className="grid grid-cols-2 gap-2">
        <button className="btn-primary" onClick={() => save(api.update('selections', { id: sel.id }, { published: !sel.published }), sel.published ? 'Despublicada' : 'Publicada no site')}>{sel.published ? 'Despublicar' : 'Publicar no site'}</button>
        <button className="btn-ghost text-red-300" onClick={() => save(api.remove('selections', { id: sel.id }), 'Seleção apagada')}>Apagar</button>
      </div>
    </div>
  )
}

// ---------------- premiações ----------------
export function AwardsEditor() {
  const { data } = useData()
  const ed = useEdition()
  const api = useApi(); const save = useSave()
  const [edit, setEdit] = useState(null)
  const list = data.awards.filter((a) => a.edition_id === ed.edition?.id).sort((a, b) => a.sort - b.sort)
  const create = async () => { const row = { id: api.uuid(), edition_id: ed.edition.id, name: 'Novo prêmio', sort: list.length + 1 }; if (await save(api.insert('awards', row))) setEdit(row) }
  return (
    <div>
      <H action={<button className="btn-primary py-2" onClick={create}><Plus size={16} />Novo</button>}>Premiações</H>
      <Card className="divide-y divide-line/70">
        {list.map((a) => <button key={a.id} onClick={() => setEdit(a)} className="w-full text-left px-4 py-3 flex items-center"><span className="flex-1 text-white">{a.name}</span><span className="text-xs text-prata/60">{ed.playerById.get(a.winner_player_id)?.name || a.winner_text || 'a definir'}</span></button>)}
      </Card>
      {edit && <AwardSheet award={edit} ed={ed} onClose={() => setEdit(null)} />}
    </div>
  )
}

function AwardSheet({ award, ed, onClose }) {
  const { data } = useData()
  const api = useApi(); const save = useSave()
  const [f, setF] = useState({ ...award })
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e?.target ? e.target.value : e }))
  const cands = data.award_candidates.filter((c) => c.award_id === award.id)
  const [cand, setCand] = useState('')
  const opts = ed.rosters.map((r) => ed.playerById.get(r.player_id)).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name))
  const sponsors = data.sponsors.filter((s) => !s.edition_id || s.edition_id === ed.edition.id)
  const go = async () => {
    const ok = await save(api.update('awards', { id: award.id }, { name: f.name, description: f.description || null, winner_player_id: f.winner_player_id || null, winner_text: f.winner_text || null, sponsor_id: f.sponsor_id || null, photo_url: f.photo_url || null, video_url: f.video_url || null, sort: Number(f.sort) || 0 }))
    if (ok) onClose()
  }
  return (
    <Sheet open onClose={onClose} title={award.name}>
      <div className="space-y-3">
        <Field label="Nome do prêmio"><input value={f.name} onChange={set('name')} /></Field>
        <Field label="Descrição"><input value={f.description || ''} onChange={set('description')} /></Field>
        <Field label="Vencedor"><select value={f.winner_player_id || ''} onChange={set('winner_player_id')}><option value="">A definir</option>{opts.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
        <Field label="Ou vencedor em texto (ex.: seleção do campeonato)"><input value={f.winner_text || ''} onChange={set('winner_text')} /></Field>
        <Field label="Patrocinador do prêmio"><select value={f.sponsor_id || ''} onChange={set('sponsor_id')}><option value="">Nenhum</option>{sponsors.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
        <ImageField label="Foto" value={f.photo_url} onChange={set('photo_url')} folder="premios" max={1400} />
        <Field label="Vídeo (link)"><input value={f.video_url || ''} onChange={set('video_url')} /></Field>
        <div>
          <p className="text-xs text-prata/70 mb-1">Candidatos</p>
          <div className="flex gap-2 mb-2"><select value={cand} onChange={(e) => setCand(e.target.value)}><option value="">Adicionar candidato</option>{opts.filter((p) => !cands.some((c) => c.player_id === p.id)).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
            <button className="btn-ghost" disabled={!cand} onClick={async () => { await api.insert('award_candidates', { award_id: award.id, player_id: cand }); setCand('') }}><Plus size={16} /></button></div>
          <div className="flex flex-wrap gap-2">{cands.map((c) => <button key={c.player_id} className="text-xs bg-midnight border border-line rounded-full px-3 py-1.5 text-prata" onClick={() => api.remove('award_candidates', { award_id: award.id, player_id: c.player_id })}>✕ {ed.playerById.get(c.player_id)?.name}</button>)}</div>
        </div>
        <button className="btn-primary w-full" onClick={go}>Salvar prêmio</button>
        <button className="btn-ghost w-full text-red-300" onClick={async () => { if (await save(api.remove('awards', { id: award.id }), 'Prêmio apagado')) onClose() }}>Apagar prêmio</button>
      </div>
    </Sheet>
  )
}

// ---------------- patrocinadores ----------------
const TIERS = [['ultimate', 'Ultimate (naming rights)'], ['master', 'Master'], ['gold', 'Gold'], ['silver', 'Silver'], ['bronze', 'Bronze'], ['partner', 'Official Partner']]
export function SponsorsEditor() {
  const { data } = useData()
  const ed = useEdition()
  const [edit, setEdit] = useState(null)
  const list = data.sponsors.filter((s) => !s.edition_id || s.edition_id === ed.edition?.id)
  return (
    <div>
      <H action={<button className="btn-primary py-2" onClick={() => setEdit({})}><Plus size={16} />Novo</button>}>Patrocinadores</H>
      <p className="text-sm text-prata/70 mb-3">Só aparece no site quem você cadastrar aqui, com a logo autorizada.</p>
      <Card className="divide-y divide-line/70">
        {list.length === 0 && <p className="p-4 text-sm text-prata/60">Nenhum patrocinador cadastrado.</p>}
        {list.map((s) => <button key={s.id} onClick={() => setEdit(s)} className="w-full text-left px-4 py-3 flex items-center gap-3">{s.logo_url ? <img src={s.logo_url} alt="" className="w-10 h-10 object-contain" /> : <span className="w-10 h-10 rounded bg-line" />}<span className="flex-1 text-white">{s.name}</span><span className="text-xs text-prata/60">{TIERS.find((t) => t[0] === s.tier)?.[1]}{s.active ? '' : ' · oculto'}</span></button>)}
      </Card>
      {edit && <SponsorSheet s={edit} ed={ed} onClose={() => setEdit(null)} />}
    </div>
  )
}
function SponsorSheet({ s, ed, onClose }) {
  const api = useApi(); const save = useSave()
  const [f, setF] = useState({ name: '', tier: 'partner', logo_url: null, link_url: '', sort: 0, active: true, ...s })
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e?.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e }))
  const go = async () => {
    const row = { name: f.name, tier: f.tier, logo_url: f.logo_url, link_url: f.link_url || null, sort: Number(f.sort) || 0, active: f.active, edition_id: ed.edition.id }
    const ok = await save(s.id ? api.update('sponsors', { id: s.id }, row) : api.insert('sponsors', { id: api.uuid(), ...row }))
    if (ok) onClose()
  }
  return (
    <Sheet open onClose={onClose} title={s.id ? s.name : 'Novo patrocinador'}>
      <div className="space-y-3">
        <ImageField label="Logo autorizada" value={f.logo_url} onChange={set('logo_url')} folder="patrocinadores" max={600} />
        <Field label="Nome"><input value={f.name} onChange={set('name')} /></Field>
        <div className="grid grid-cols-2 gap-2"><Field label="Cota"><select value={f.tier} onChange={set('tier')}>{TIERS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field><Field label="Ordem"><input type="number" value={f.sort} onChange={set('sort')} /></Field></div>
        <Field label="Link (Instagram ou site)"><input value={f.link_url || ''} onChange={set('link_url')} /></Field>
        <label className="flex items-center gap-2 text-sm text-white"><input type="checkbox" className="w-5 h-5" checked={f.active} onChange={set('active')} />Mostrar no site</label>
        <button className="btn-primary w-full" disabled={!f.name} onClick={go}>Salvar</button>
        {s.id && <button className="btn-ghost w-full text-red-300" onClick={async () => { if (await save(api.remove('sponsors', { id: s.id }), 'Apagado')) onClose() }}>Apagar</button>}
      </div>
    </Sheet>
  )
}

// ---------------- notícias ----------------
export function NewsEditor() {
  const { data } = useData()
  const ed = useEdition()
  const [edit, setEdit] = useState(null)
  const list = [...data.news].sort((a, b) => b.published_at.localeCompare(a.published_at))
  return (
    <div>
      <H action={<button className="btn-primary py-2" onClick={() => setEdit({})}><Plus size={16} />Nova</button>}>Notícias</H>
      <Card className="divide-y divide-line/70">
        {list.length === 0 && <p className="p-4 text-sm text-prata/60">Nenhuma notícia.</p>}
        {list.map((n) => <button key={n.id} onClick={() => setEdit(n)} className="w-full text-left px-4 py-3"><p className="text-white">{n.title}</p><p className="text-xs text-prata/60">{fmtDateTime(n.published_at)}{n.published ? '' : ' · rascunho'}{n.pinned ? ' · destaque' : ''}</p></button>)}
      </Card>
      {edit && <NewsSheet n={edit} ed={ed} onClose={() => setEdit(null)} />}
    </div>
  )
}
function NewsSheet({ n, ed, onClose }) {
  const api = useApi(); const save = useSave()
  const [f, setF] = useState({ title: '', body: '', image_url: null, video_url: '', pinned: false, published: true, ...n })
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e?.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e }))
  const go = async () => {
    const row = { title: f.title, body: f.body, image_url: f.image_url, video_url: f.video_url || null, pinned: f.pinned, published: f.published, edition_id: ed.edition.id }
    const ok = await save(n.id ? api.update('news', { id: n.id }, row) : api.insert('news', { id: api.uuid(), published_at: new Date().toISOString(), ...row }), 'Notícia salva')
    if (ok) onClose()
  }
  return (
    <Sheet open onClose={onClose} title={n.id ? 'Editar notícia' : 'Nova notícia'}>
      <div className="space-y-3">
        <Field label="Título"><input value={f.title} onChange={set('title')} /></Field>
        <ImageField label="Imagem" value={f.image_url} onChange={set('image_url')} folder="noticias" max={1600} />
        <Field label="Texto (## para subtítulo, - para lista)"><textarea rows={8} value={f.body || ''} onChange={set('body')} /></Field>
        <Field label="Vídeo do YouTube (opcional)"><input value={f.video_url || ''} onChange={set('video_url')} /></Field>
        <label className="flex items-center gap-2 text-sm text-white"><input type="checkbox" className="w-5 h-5" checked={f.pinned} onChange={set('pinned')} />Destaque</label>
        <label className="flex items-center gap-2 text-sm text-white"><input type="checkbox" className="w-5 h-5" checked={f.published} onChange={set('published')} />Publicada</label>
        <button className="btn-primary w-full" disabled={!f.title} onClick={go}>Salvar</button>
        {n.id && <button className="btn-ghost w-full text-red-300" onClick={async () => { if (await save(api.remove('news', { id: n.id }), 'Apagada')) onClose() }}>Apagar</button>}
      </div>
    </Sheet>
  )
}

// ---------------- mídia ----------------
// As edições antigas vivem no arquivo do site: nelas a mídia é guardada pelo número da edição.
const ondeMora = (e) => ({ edition_id: e?.is_current ? e.id : null, edition_number: e?.number ?? null })
const TIPO_VIDEO = [['jogo', 'Jogo completo'], ['melhores', 'Melhores momentos'], ['gol', 'Gol'], ['bastidor', 'Bastidores'], ['video', 'Outro']]

export function MediaEditor() {
  const { data } = useData()
  const { list: videos } = useVideos()
  const ed = useEdition()
  const api = useApi(); const save = useSave()
  const [editionId, setEditionId] = useState(ed.edition?.id)
  const [edit, setEdit] = useState(null)
  const e = data.editions.find((x) => x.id === editionId)
  const daEdicao = data.media.filter((m) => m.edition_id === editionId || (e?.number != null && m.edition_number === e.number)).sort((a, b) => a.sort - b.sort)
  const fotos = daEdicao.filter((m) => m.kind === 'foto')
  const vids = videos.filter((v) => v.n === e?.number)
  return (
    <div className="space-y-4">
      <H action={<button className="btn-primary py-2" onClick={() => setEdit({})}><Plus size={16} />Vídeo</button>}>Fotos e vídeos</H>
      <select aria-label="Edição" value={editionId} onChange={(x) => setEditionId(x.target.value)}>{data.editions.map((x) => <option key={x.id} value={x.id}>{x.subtitle || x.name}</option>)}</select>
      <Card className="divide-y divide-line/70">
        {vids.length === 0 && <p className="p-4 text-sm text-prata/70">Nenhum vídeo nesta edição. Toque em Vídeo e cole o link do YouTube: ele aparece na Supercopa TV na hora.</p>}
        {vids.map((v) => {
          const m = data.media.find((x) => x.id === v.id)
          const corpo = <><span className="min-w-0 flex-1"><span className="block text-white truncate">{v.title}</span><span className="block text-xs text-prata/60 truncate">{TIPO_VIDEO.find(([k]) => k === v.kind)?.[1]}{m ? '' : ', pelo link da partida'}</span></span></>
          return m ? <button key={v.id} onClick={() => setEdit(m)} className="w-full text-left px-4 py-3 flex items-center gap-3">{corpo}</button> : <div key={v.id} className="px-4 py-3 flex items-center gap-3">{corpo}</div>
        })}
      </Card>
      <ImageField label="Adicionar foto" value={null} folder="galeria" max={1600} onChange={(url) => url && save(api.insert('media', { id: api.uuid(), ...ondeMora(e), kind: 'foto', url, sort: fotos.length + 1 }), 'Foto adicionada')} />
      <div className="grid grid-cols-3 gap-2">
        {fotos.map((m) => (
          <div key={m.id} className="relative">
            <img src={m.url} alt="" className="w-full aspect-square object-cover rounded-xl" />
            <button aria-label="Apagar foto" className="absolute top-1 right-1 bg-black/70 rounded-full p-1.5" onClick={() => save(api.remove('media', { id: m.id }), 'Removido')}><Trash2 size={14} className="text-white" /></button>
          </div>
        ))}
      </div>
      {edit && <VideoSheet v={edit} edicao={e} ed={ed} onClose={() => setEdit(null)} />}
    </div>
  )
}

function VideoSheet({ v, edicao, ed, onClose }) {
  const api = useApi(); const save = useSave()
  const [f, setF] = useState({ url: '', kind: 'jogo', caption: '', match_id: '', player_id: '', ...Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x ?? ''])) })
  const [apagar, setApagar] = useState(false)
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e?.target ? e.target.value : e }))
  const url = f.url.trim(), yt = youtubeId(url), atual = !!edicao?.is_current
  const nome = (t) => teamLabel(ed.teamById.get(t))
  const jogos = [...ed.matches].sort(matchOrder)
  const m = jogos.find((x) => x.id === f.match_id)
  const atletas = ed.rosters.filter((r) => !m?.home_team_id || r.team_id === m.home_team_id || r.team_id === m.away_team_id)
    .map((r) => ({ id: r.player_id, nome: ed.playerById.get(r.player_id)?.name || '', time: nome(r.team_id) })).filter((x) => x.nome).sort((a, b) => a.nome.localeCompare(b.nome))
  const go = async () => {
    const row = { ...ondeMora(edicao), url, kind: f.kind, caption: f.caption.trim() || null, match_id: atual ? f.match_id || null : null, player_id: atual ? f.player_id || null : null }
    const ok = await save(v.id ? api.update('media', { id: v.id }, row) : api.insert('media', { id: api.uuid(), sort: 0, created_at: new Date().toISOString(), ...row }), v.id ? 'Vídeo salvo' : 'Vídeo na Supercopa TV')
    if (ok) onClose()
  }
  return (
    <Sheet open onClose={onClose} title={v.id ? 'Editar vídeo' : 'Novo vídeo'}>
      <div className="space-y-3">
        <Field label="Link do vídeo"><input inputMode="url" autoCapitalize="off" value={f.url} onChange={set('url')} placeholder="https://youtube.com/..." /></Field>
        {url && (yt ? <img src={`https://i.ytimg.com/vi/${yt}/hqdefault.jpg`} alt="Capa do vídeo" className="w-full aspect-video object-cover rounded-xl" /> : <p className="text-sm text-amber-300">{/^https?:\/\//.test(url) ? 'Esse link abre fora do site. Para tocar dentro da Supercopa TV, use o link do YouTube.' : 'Cole o link inteiro, começando com https.'}</p>)}
        <div>
          <span className="text-xs text-prata/70 block mb-1.5">Tipo</span>
          <div className="flex flex-wrap gap-2">{TIPO_VIDEO.map(([k, l]) => <button key={k} type="button" aria-pressed={f.kind === k} onClick={() => set('kind')(k)} className={`px-3.5 py-2 rounded-full text-sm border ${f.kind === k ? 'bg-eletrico border-eletrico text-white' : 'border-line text-prata/80'}`}>{l}</button>)}</div>
        </div>
        {atual && <Field label="Partida"><select value={f.match_id} onChange={set('match_id')}><option value="">Nenhuma</option>{jogos.map((x) => <option key={x.id} value={x.id}>{x.home_team_id && x.away_team_id ? `${nome(x.home_team_id)} x ${nome(x.away_team_id)}` : `${PHASE_LABEL[x.phase]} ${x.code || ''}`}, {fmtDateTime(x.scheduled_at)}</option>)}</select></Field>}
        {atual && <Field label={f.kind === 'gol' ? 'Quem fez o gol' : 'Jogador em destaque (opcional)'}><select value={f.player_id} onChange={set('player_id')}><option value="">Nenhum</option>{atletas.map((x) => <option key={x.id} value={x.id}>{x.nome} ({x.time})</option>)}</select></Field>}
        <Field label={atual ? 'Título (se deixar vazio, o site monta sozinho)' : 'Título'}><input value={f.caption} onChange={set('caption')} /></Field>
        <button className="btn-primary w-full" disabled={!/^https?:\/\//.test(url)} onClick={go}>Salvar</button>
        {v.id && <button className="btn-ghost w-full text-red-300" onClick={() => setApagar(true)}>Apagar</button>}
      </div>
      <Confirm open={apagar} danger yes="Apagar" text="Tirar este vídeo da Supercopa TV? No YouTube ele continua." onNo={() => setApagar(false)} onYes={async () => { if (await save(api.remove('media', { id: v.id }), 'Apagado')) onClose() }} />
    </Sheet>
  )
}

// ---------------- edição atual, regulamento, desempate e redes ----------------
export function EditionEditor() {
  const { settings } = useData()
  const ed = useEdition()
  const api = useApi(); const save = useSave()
  const e = ed.edition
  const [f, setF] = useState(null)
  const [social, setSocial] = useState(settings.social || { instagram: '', youtube: '', tiktok: '' })
  const [tv, setTv] = useState(settings.transmissao || { on: false, url: '' })
  const salvaTv = (v) => { setTv(v); return save(api.upsert('settings', { key: 'transmissao', value: v }), v.on ? 'Transmissão no ar no site' : 'Transmissão fora do site') }
  useEffect(() => { if (e && !f) setF({ ...e, starts: toLocalInput(e.starts_at), ends: toLocalInput(e.ends_at) }) }, [e, f])
  if (!f) return null
  const set = (k) => (ev) => setF((x) => ({ ...x, [k]: ev?.target ? (ev.target.type === 'checkbox' ? ev.target.checked : ev.target.value) : ev }))
  const tb = f.tiebreakers || []
  const moveTb = (i, d) => { const a = [...tb]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; setF((x) => ({ ...x, tiebreakers: a })) }
  const go = async () => {
    await save(api.update('editions', { id: e.id }, { name: f.name, subtitle: f.subtitle, year: Number(f.year), number: f.number === '' || f.number == null ? null : Number(f.number), starts_at: fromLocalInput(f.starts), ends_at: fromLocalInput(f.ends), venue: f.venue, city: f.city, regulation: f.regulation, tiebreakers: f.tiebreakers, status: f.status, confirmed: f.confirmed, cover_url: f.cover_url }), 'Edição salva')
    await api.upsert('settings', { key: 'social', value: social })
  }
  return (
    <div className="space-y-3">
      <H>Edição atual</H>
      <Card className="p-3 space-y-2">
        <p className="text-sm text-white">Transmissão ao vivo</p>
        <Field label="Link do YouTube (vale para todos os jogos)"><input value={tv.url || ''} onChange={(ev) => setTv((v) => ({ ...v, url: ev.target.value }))} placeholder="https://youtube.com/live/..." /></Field>
        {tv.on ? <button className="btn-danger w-full" onClick={() => salvaTv({ ...tv, on: false })}>Tirar do site</button> : <button className="btn-primary w-full" disabled={!tv.url} onClick={() => salvaTv({ ...tv, on: true })}>Colocar no ar no site</button>}
      </Card>
      <div className="grid grid-cols-2 gap-2"><Field label="Nome"><input value={f.name} onChange={set('name')} /></Field><Field label="Subtítulo"><input value={f.subtitle || ''} onChange={set('subtitle')} /></Field></div>
      <div className="grid grid-cols-2 gap-2"><Field label="Ano"><input type="number" value={f.year} onChange={set('year')} /></Field><Field label="Nº da edição"><input type="number" value={f.number ?? ''} onChange={set('number')} /></Field></div>
      <div className="grid grid-cols-2 gap-2"><Field label="Início (contagem regressiva)"><input type="datetime-local" value={f.starts} onChange={set('starts')} /></Field><Field label="Término"><input type="datetime-local" value={f.ends} onChange={set('ends')} /></Field></div>
      <div className="grid grid-cols-2 gap-2"><Field label="Local"><input value={f.venue || ''} onChange={set('venue')} /></Field><Field label="Cidade"><input value={f.city || ''} onChange={set('city')} /></Field></div>
      <Field label="Situação"><select value={f.status} onChange={set('status')}><option value="agendada">Agendada</option><option value="em_andamento">Em andamento</option><option value="encerrada">Encerrada</option></select></Field>
      <label className="flex items-center gap-2 text-sm text-white"><input type="checkbox" className="w-5 h-5" checked={f.confirmed} onChange={set('confirmed')} />Dados conferidos (entra no ranking histórico)</label>
      <ImageField label="Capa da edição" value={f.cover_url} onChange={set('cover_url')} folder="edicoes" max={1600} />
      <Card className="p-3">
        <p className="text-sm text-white mb-2">Critérios de desempate (em ordem)</p>
        {tb.map((c, i) => <div key={c} className="flex items-center gap-2 py-1"><span className="text-xs text-prata/60 w-4">{i + 1}</span><span className="flex-1 text-sm text-white">{criteriaLabel(c)}</span><button onClick={() => moveTb(i, -1)} className="p-1"><ArrowUp size={16} /></button><button onClick={() => moveTb(i, 1)} className="p-1"><ArrowDown size={16} /></button><button onClick={() => setF((x) => ({ ...x, tiebreakers: tb.filter((y) => y !== c) }))} className="p-1 text-red-300"><Trash2 size={16} /></button></div>)}
        <select className="mt-2" value="" onChange={(ev) => ev.target.value && setF((x) => ({ ...x, tiebreakers: [...tb, ev.target.value] }))}><option value="">Adicionar critério</option>{ALL_CRITERIA.filter((c) => !tb.includes(c)).map((c) => <option key={c} value={c}>{criteriaLabel(c)}</option>)}</select>
      </Card>
      <Field label="Regulamento (## para título, - para lista)"><textarea rows={12} value={f.regulation || ''} onChange={set('regulation')} /></Field>
      <Card className="p-3 space-y-2"><p className="text-sm text-white">Redes sociais</p>
        {['instagram', 'youtube', 'tiktok'].map((k) => <Field key={k} label={k}><input value={social[k] || ''} onChange={(ev) => setSocial((s) => ({ ...s, [k]: ev.target.value }))} /></Field>)}
      </Card>
      <button className="btn-primary w-full" onClick={go}>Salvar edição</button>
    </div>
  )
}

// ---------------- histórico (edições anteriores) ----------------
export function HistoryEditor() {
  const { data } = useData()
  const api = useApi(); const save = useSave()
  const [edit, setEdit] = useState(null)
  const list = [...data.editions].filter((e) => !String(e.id).startsWith('ed-')).sort((a, b) => b.year - a.year || (b.number || 0) - (a.number || 0))
  const fromFile = data.editions.filter((e) => String(e.id).startsWith('ed-')).length
  return (
    <div>
      <H action={<button className="btn-primary py-2" onClick={() => setEdit({})}><Plus size={16} />Edição</button>}>Histórico</H>
      {fromFile > 0 && <p className="text-sm text-prata/70 mb-3">As {fromFile} edições antigas (2022 a 2026) vêm do arquivo do acervo, montado a partir do Copa Fácil e dos posts. Correções nelas: manda pro Claude.</p>}
      <p className="text-sm text-prata/70 mb-3">Cadastre as edições anteriores. Campeão e vice podem ir em texto quando não houver dados completos. Só marque "dados conferidos" quando os números estiverem certos.</p>
      <Card className="divide-y divide-line/70">
        {list.map((e) => <button key={e.id} onClick={() => setEdit(e)} className="w-full text-left px-4 py-3 flex items-center"><span className="flex-1 text-white">{e.year} · {e.subtitle || e.name}</span><span className="text-xs text-prata/60">{e.is_current ? 'atual' : ''}{e.confirmed ? ' · conferida' : ''}</span></button>)}
      </Card>
      {edit && (
        <HistorySheet e={edit} onClose={() => setEdit(null)} api={api} save={save} />
      )}
      <AliasEditor api={api} save={save} />
    </div>
  )
}

// Apelidos que viram um nome só nos rankings de todos os tempos.
function AliasEditor({ api, save }) {
  const { settings } = useData()
  const [text, setText] = useState(Object.entries(settings.acervo_alias_painel || {}).map(([k, v]) => `${k} = ${v}`).join('\n'))
  const go = () => {
    const value = Object.fromEntries(text.split('\n').map((l) => l.split('=').map((x) => x.trim())).filter(([k, v]) => k && v))
    save(api.upsert('settings', { key: 'acervo_alias_painel', value }))
  }
  return (
    <div className="mt-6">
      <H>Nomes do acervo</H>
      <p className="text-sm text-prata/70 mb-2">Um por linha, no formato <b>como aparece = nome certo</b>. Serve para juntar apelidos e grafias diferentes do mesmo jogador nos rankings. Vale por cima da lista que já vem no acervo.</p>
      <textarea rows={10} value={text} onChange={(e) => setText(e.target.value)} className="font-mono text-sm" />
      <button className="btn-primary w-full mt-2" onClick={go}>Salvar nomes</button>
    </div>
  )
}
function HistorySheet({ e, onClose, api, save }) {
  const a0 = e.archive || {}
  const [f, setF] = useState({ year: new Date().getFullYear(), name: 'Supercopa Racha', subtitle: '', champion_name: '', runner_up_name: '', notes: '', confirmed: false, cover_url: null, venue: '', ...e,
    period: a0.period || '', fh: a0.final?.home || '', fa: a0.final?.away || '', fs: a0.final?.score || '', final_note: a0.final_note || '',
    awardsText: (a0.awards || []).filter((w) => w.label !== 'Campeão').map((w) => `${w.label}: ${w.name}${w.detail ? ` · ${w.detail}` : ''}`).join('\n') })
  const set = (k) => (ev) => setF((x) => ({ ...x, [k]: ev?.target ? (ev.target.type === 'checkbox' ? ev.target.checked : ev.target.value) : ev }))
  const go = async () => {
    const awards = f.awardsText.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
      const [label, rest = ''] = l.split(/:(.*)/s); const [name, detail] = rest.split('·').map((x) => x.trim())
      return detail ? { label: label.trim(), name, detail } : { label: label.trim(), name }
    })
    const archive = (e.archive || f.period || awards.length || f.fs) ? {
      ...a0, period: f.period || null, final_note: f.final_note || null,
      final: f.fh && f.fa && f.fs ? { home: f.fh, away: f.fa, score: f.fs.replace(/\s*[x×]\s*/i, ' × ') } : null,
      awards: [...(f.champion_name ? [{ label: 'Campeão', name: f.champion_name }] : []), ...awards],
    } : null
    const row = { year: Number(f.year), name: f.name, subtitle: f.subtitle || null, number: f.number ? Number(f.number) : null, champion_name: f.champion_name || null, runner_up_name: f.runner_up_name || null, notes: f.notes || null, confirmed: f.confirmed, cover_url: f.cover_url, venue: f.venue || null, ...(e.is_current ? {} : { archive }) }
    const ok = await save(e.id ? api.update('editions', { id: e.id }, row) : api.insert('editions', { id: api.uuid(), status: 'encerrada', is_current: false, ...row }))
    if (ok) onClose()
  }
  return (
    <Sheet open onClose={onClose} title={e.id ? `${e.year}` : 'Nova edição'}>
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2"><Field label="Ano"><input type="number" value={f.year} onChange={set('year')} /></Field><Field label="Nº da edição"><input type="number" value={f.number ?? ''} onChange={set('number')} /></Field></div>
        <Field label="Nome da edição (ex.: SUPERMUNDIAL)"><input value={f.subtitle || ''} onChange={set('subtitle')} /></Field>
        <Field label="Local"><input value={f.venue || ''} onChange={set('venue')} /></Field>
        <div className="grid grid-cols-2 gap-2"><Field label="Campeão"><input value={f.champion_name || ''} onChange={set('champion_name')} /></Field><Field label="Vice"><input value={f.runner_up_name || ''} onChange={set('runner_up_name')} /></Field></div>
        {!e.is_current && <>
          <Field label="Período (ex.: 19–20 Jul 2025)"><input value={f.period} onChange={set('period')} /></Field>
          <div className="grid grid-cols-[1fr_5rem_1fr] gap-2"><Field label="Final: mandante"><input value={f.fh} onChange={set('fh')} /></Field><Field label="Placar"><input value={f.fs} onChange={set('fs')} placeholder="2 x 0" /></Field><Field label="Visitante"><input value={f.fa} onChange={set('fa')} /></Field></div>
          <Field label="Observação da final"><input value={f.final_note} onChange={set('final_note')} /></Field>
          <Field label="Premiados (um por linha: Prêmio: Nome · detalhe)"><textarea rows={5} value={f.awardsText} onChange={set('awardsText')} placeholder={'Artilheiro: Vini Griz · 7 gols\nMelhor jogador: Caio Lopes'} /></Field>
          {(a0.groups || a0.scorers) && <p className="text-xs text-prata/60">Tabela, artilharia e assistências desta edição já estão no arquivo e continuam como estão.</p>}
        </>}
        <Field label="Resumo"><textarea rows={4} value={f.notes || ''} onChange={set('notes')} /></Field>
        <ImageField label="Capa" value={f.cover_url} onChange={set('cover_url')} folder="edicoes" max={1600} />
        <label className="flex items-center gap-2 text-sm text-white"><input type="checkbox" className="w-5 h-5" checked={!!f.confirmed} onChange={set('confirmed')} />Dados conferidos</label>
        <button className="btn-primary w-full" onClick={go}>Salvar</button>
      </div>
    </Sheet>
  )
}

// ---------------- alterações ----------------
const TABLE_LABEL = { matches: 'Partida', events: 'Lance', match_players: 'Escalação', players: 'Jogador', rosters: 'Elenco', teams: 'Equipe', editions: 'Edição', news: 'Notícia', sponsors: 'Patrocinador', awards: 'Prêmio', award_candidates: 'Candidato', selections: 'Seleção', selection_players: 'Seleção', media: 'Mídia', settings: 'Configuração' }
const OP = { INSERT: 'criou', UPDATE: 'alterou', DELETE: 'apagou' }
export function AuditLog() {
  const { data } = useData()
  const [rows, setRows] = useState(null)
  useEffect(() => {
    if (MOCK) { setRows([]); return }
    supabase.from('audit_log').select('*').order('at', { ascending: false }).limit(300).then(({ data: d }) => setRows(d || []))
  }, [])
  const pName = useMemo(() => new Map(data.players.map((p) => [p.id, p.name])), [data.players])
  const describe = (r) => {
    const x = r.new_data || r.old_data || {}
    if (r.table_name === 'events') return `${EV[x.type]?.label || x.type} · ${pName.get(x.player_id) || ''}`
    if (r.table_name === 'matches' && r.op === 'UPDATE') {
      const ch = Object.keys(r.new_data || {}).filter((k) => k !== 'updated_at' && JSON.stringify(r.new_data[k]) !== JSON.stringify(r.old_data?.[k]))
      return ch.join(', ')
    }
    return x.name || x.title || pName.get(x.player_id) || ''
  }
  return (
    <div>
      <H>Alterações</H>
      <p className="text-sm text-prata/70 mb-3">Tudo o que foi feito no painel, do mais recente para o mais antigo.</p>
      <Card className="divide-y divide-line/70">
        {rows === null && <p className="p-4 text-sm text-prata/60">Carregando…</p>}
        {rows?.length === 0 && <p className="p-4 text-sm text-prata/60">Nada registrado ainda.</p>}
        {rows?.map((r) => (
          <div key={r.id} className="px-4 py-2.5 text-sm">
            <p className="text-white">{TABLE_LABEL[r.table_name] || r.table_name} · {OP[r.op]}</p>
            <p className="text-xs text-prata/60">{fmtDateTime(r.at)} · {r.actor} · {describe(r)}</p>
          </div>
        ))}
      </Card>
    </div>
  )
}

export { PHASE_LABEL }
