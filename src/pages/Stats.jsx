import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useData, useEdition } from '../lib/store'
import { ranking, RANKINGS } from '../lib/compute'
import { Avatar, Card, Crest, Empty, PageTitle, Tabs } from '../components/ui'
import { SelectionPitch } from './Home'
import { NotaBadge } from '../components/LiveLineup'
import { notaConfig } from '../lib/live'

export default function Stats() {
  const [params] = useSearchParams()
  const [tab, setTab] = useState(params.get('aba') || 'G')
  const ed = useEdition()
  const { data, settings } = useData()
  const showNota = notaConfig(settings).publica !== false
  const tabs = [...RANKINGS.filter((r) => !r.nota || showNota).map((r) => ({ value: r.key, label: r.label })), { value: 'selecao', label: 'Seleção da rodada' }]
  const def = RANKINGS.find((r) => r.key === tab)
  const list = def ? ranking(ed.stats, tab) : []
  const selections = data.selections.filter((s) => s.edition_id === ed.edition?.id && s.published).sort((a, b) => (b.round || 0) - (a.round || 0))

  return (
    <div>
      <PageTitle>Estatísticas</PageTitle>
      <Tabs className="mb-4" value={tab} onChange={setTab} tabs={tabs} />
      {tab === 'selecao' ? (
        selections.length ? <div className="space-y-6">{selections.map((s) => <div key={s.id}><h2 className="font-display font-black italic uppercase text-white mb-3">{s.title}</h2><SelectionPitch selection={s} /></div>)}</div>
          : <Empty>A seleção da rodada é escolhida pela organização e aparece aqui depois de publicada.</Empty>
      ) : (
        <Card key={tab} className="stagger">
          <div className="flex text-xs text-prata/60 px-4 py-2 border-b border-line"><span className="w-8">#</span><span className="flex-1">Jogador</span><span>{def?.short}</span></div>
          {list.length === 0 ? <Empty>{tab === 'cs' ? 'Aparece quando o goleiro estiver marcado na escalação de um jogo sem gols sofridos.' : tab === 'nota' ? 'As notas aparecem quando os jogos começarem e os lances forem lançados.' : 'Ainda sem registros nesta categoria.'}</Empty> : list.map((s, i) => {
            const team = ed.teamById.get(s.roster?.team_id)
            return (
              <Link key={s.pid} to={`/jogador/${s.pid}`} style={{ '--i': Math.min(i + 1, 14) }} className="press flex items-center gap-3 px-4 py-2.5 border-b border-line/60 last:border-0 hover:bg-white/5">
                <span className={`w-5 text-sm ${s.pos <= 3 ? 'text-amber-300 font-bold' : 'text-prata/60'}`}>{s.pos}</span>
                <Avatar player={s.player} size={38} />
                <div className="flex-1 min-w-0">
                  <p className="text-white truncate">{s.player.name}</p>
                  <p className="text-xs text-prata/60 flex items-center gap-1"><Crest team={team} size={13} />{team?.name}{tab === 'media' ? ` · ${s.G} gols em ${s.J} jogos` : ''}{tab === 'nota' ? ` · ${s.notas} ${s.notas === 1 ? 'jogo' : 'jogos'}` : ''}</p>
                </div>
                <span className="font-display font-black text-xl text-white tabular-nums">
                  {tab === 'cards' ? <span className="text-base">🟨{s.ama} 🟥{s.ver}</span> : tab === 'nota' ? <NotaBadge value={s.value} className="!text-[15px] !h-7 !min-w-[3.2rem]" /> : def.fmt ? def.fmt(s.value) : s.value}
                </span>
              </Link>
            )
          })}
        </Card>
      )}
      <p className="text-xs text-prata/50 mt-4">Só entram números registrados pela organização durante os jogos. Gols da disputa de pênaltis não contam para a artilharia. Partidas disputadas contam a partir da escalação confirmada de cada jogo.</p>
    </div>
  )
}
