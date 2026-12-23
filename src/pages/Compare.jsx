import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useEdition } from '../lib/store'
import { Avatar, Card, Crest, PageTitle, UnderTabs } from '../components/ui'
import { norm } from '../lib/acervo'
import { useAcervo } from './History'
import { Grow, Select } from '../components/motion'

const HIST = [['G', 'Gols'], ['A', 'Assistências'], ['GA', 'Gols + assistências'], ['T', 'Títulos'], ['mvp', 'Melhor jogador'], ['art', 'Artilharias']]
const ROWS = [['J', 'Jogos'], ['G', 'Gols'], ['A', 'Assistências'], ['GA', 'Gols + assistências'], ['media', 'Gols por jogo'], ['motm', 'Craque da partida'], ['ama', 'Amarelos'], ['ver', 'Vermelhos']]

export default function Compare() {
  const [params] = useSearchParams()
  const ed = useEdition()
  const opts = ed.rosters.map((r) => ({ r, p: ed.playerById.get(r.player_id) })).filter((x) => x.p).sort((a, b) => a.p.name.localeCompare(b.p.name))
  const acervo = useAcervo()
  // começa pelos dois com mais gols e assistências na história
  const [top] = useState(() => [...opts].map((o) => ({ id: o.p.id, n: acervo.byKey.get(norm(acervo.canon(o.p.name)))?.GA || 0 })).sort((x, y) => y.n - x.n))
  const [a, setA] = useState(params.get('a') || top[0]?.id || '')
  const [b, setB] = useState(params.get('b') || top.find((o) => o.id !== a)?.id || '')
  const [modo, setModo] = useState(ed.stats.some((s) => s.J || s.G) ? 'edicao' : 'historia')
  const hist = modo === 'historia'
  const num = (pid) => (hist ? acervo.byKey.get(norm(acervo.canon(ed.playerById.get(pid)?.name))) : ed.stats.find((s) => s.pid === pid))
  const sa = num(a), sb = num(b)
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
      <PageTitle sub={hist ? "Soma do que está registrado nas edições de 2022 até hoje." : "Números registrados nas súmulas da edição atual."}>Comparar jogadores</PageTitle>
      <UnderTabs className="mb-3" value={modo} onChange={setModo} tabs={[{ value: 'historia', label: 'Na história' }, { value: 'edicao', label: 'Edição atual' }]} />
      <Card className="p-4">
        <div className="grid grid-cols-2 gap-4 mb-5">{side(sa, a, setA)}{side(sb, b, setB)}</div>
        <div className="space-y-4">
          {(hist ? HIST : ROWS).map(([k, l]) => {
            const va = sa?.[k] ?? 0, vb = sb?.[k] ?? 0, max = Math.max(va, vb, k === 'media' ? 0.01 : 1)
            const f = (v) => (k === 'media' ? v.toFixed(2).replace('.', ',') : v)
            return (
              <div key={k}>
                <div className="flex justify-between text-sm mb-1"><span className={`tabular-nums font-semibold ${va > vb ? 'text-white' : 'text-prata/70'}`}>{f(va)}</span><span className="text-xs text-prata/60">{l}</span><span className={`tabular-nums font-semibold ${vb > va ? 'text-white' : 'text-prata/70'}`}>{f(vb)}</span></div>
                <div className="grid grid-cols-2 gap-1">
                  <div className="h-2.5 bg-midnight rounded-l-full overflow-hidden flex justify-end"><Grow key={`a${a}${modo}`} pct={(va / max) * 100} className="bg-gradient-to-l from-eletrico to-eletrico/60" /></div>
                  <div className="h-2.5 bg-midnight rounded-r-full overflow-hidden"><Grow key={`b${b}${modo}`} pct={(vb / max) * 100} className="bg-gradient-to-r from-violeta to-violeta/60" /></div>
                </div>
              </div>
            )
          })}
        </div>
      </Card>
    </div>
  )
}
