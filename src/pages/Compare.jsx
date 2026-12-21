import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useEdition } from '../lib/store'
import { Avatar, Card, Crest, PageTitle } from '../components/ui'
import { Grow, Select } from '../components/motion'

const ROWS = [['J', 'Jogos'], ['G', 'Gols'], ['A', 'Assistências'], ['GA', 'Gols + assistências'], ['media', 'Gols por jogo'], ['motm', 'Craque da partida'], ['ama', 'Amarelos'], ['ver', 'Vermelhos']]

export default function Compare() {
  const [params] = useSearchParams()
  const ed = useEdition()
  const opts = ed.rosters.map((r) => ({ r, p: ed.playerById.get(r.player_id) })).filter((x) => x.p).sort((a, b) => a.p.name.localeCompare(b.p.name))
  const [a, setA] = useState(params.get('a') || opts[0]?.p.id || '')
  const [b, setB] = useState(params.get('b') || opts.find((o) => o.p.id !== (params.get('a') || opts[0]?.p.id))?.p.id || '')
  const sa = ed.stats.find((s) => s.pid === a), sb = ed.stats.find((s) => s.pid === b)
  const side = (s, pid, set) => {
    const p = ed.playerById.get(pid), team = ed.teamById.get(ed.rosters.find((r) => r.player_id === pid)?.team_id)
    return (
      <div className="flex flex-col items-center gap-2 text-center min-w-0">
        <div className="relative"><Avatar player={p} size={76} ring={team?.color_primary} />{team && <Crest team={team} size={28} className="absolute -bottom-1 -right-1 drop-shadow" />}</div>
        <div className="w-full"><Select label="Escolher jogador" className="text-sm" value={pid} onChange={set} options={opts.map((o) => ({ value: o.p.id, label: o.p.name, icon: <Crest team={ed.teamById.get(o.r.team_id)} size={20} /> }))} /></div>
        <span className="text-xs text-prata/70 flex items-center gap-1"><Crest team={team} size={14} />{team?.name}</span>
      </div>
    )
  }
  return (
    <div>
      <PageTitle sub="Números registrados nas súmulas da edição atual.">Comparar jogadores</PageTitle>
      <Card className="p-4">
        <div className="grid grid-cols-2 gap-4 mb-5">{side(sa, a, setA)}{side(sb, b, setB)}</div>
        <div className="space-y-4">
          {ROWS.map(([k, l]) => {
            const va = sa?.[k] ?? 0, vb = sb?.[k] ?? 0, max = Math.max(va, vb, k === 'media' ? 0.01 : 1)
            const f = (v) => (k === 'media' ? v.toFixed(2).replace('.', ',') : v)
            return (
              <div key={k}>
                <div className="flex justify-between text-sm mb-1"><span className={`tabular-nums font-semibold ${va > vb ? 'text-white' : 'text-prata/70'}`}>{f(va)}</span><span className="text-xs text-prata/60">{l}</span><span className={`tabular-nums font-semibold ${vb > va ? 'text-white' : 'text-prata/70'}`}>{f(vb)}</span></div>
                <div className="grid grid-cols-2 gap-1">
                  <div className="h-2.5 bg-midnight rounded-l-full overflow-hidden flex justify-end"><Grow key={`a${a}`} pct={(va / max) * 100} className="bg-gradient-to-l from-eletrico to-eletrico/60" /></div>
                  <div className="h-2.5 bg-midnight rounded-r-full overflow-hidden"><Grow key={`b${b}`} pct={(vb / max) * 100} className="bg-gradient-to-r from-violeta to-violeta/60" /></div>
                </div>
              </div>
            )
          })}
        </div>
      </Card>
    </div>
  )
}
