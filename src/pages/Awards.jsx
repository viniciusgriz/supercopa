import { Link } from 'react-router-dom'
import { Award as AwardIcon } from 'lucide-react'
import { useData, useEdition } from '../lib/store'
import { youtubeId } from '../lib/format'
import { Avatar, Card, Crest, Empty, PageTitle } from '../components/ui'

export function AwardList({ editionId }) {
  const { data } = useData()
  const ed = useEdition(editionId)
  const list = data.awards.filter((a) => a.edition_id === ed.edition?.id).sort((a, b) => a.sort - b.sort)
  if (!list.length) return <Empty>Premiações ainda não cadastradas.</Empty>
  return (
    <div className="grid sm:grid-cols-2 gap-3">
      {list.map((a) => {
        const w = ed.playerById.get(a.winner_player_id)
        const wt = ed.teamById.get(a.winner_team_id) || ed.teamById.get(ed.rosters.find((r) => r.player_id === a.winner_player_id)?.team_id)
        const cands = data.award_candidates.filter((c) => c.award_id === a.id).map((c) => ed.playerById.get(c.player_id)).filter(Boolean)
        const sponsor = data.sponsors.find((s) => s.id === a.sponsor_id)
        const yt = youtubeId(a.video_url || '')
        return (
          <Card key={a.id} className="overflow-hidden">
            {a.photo_url && <img src={a.photo_url} alt="" className="w-full aspect-video object-cover" loading="lazy" />}
            <div className="p-4">
              <div className="flex items-center gap-2"><AwardIcon className="text-amber-300" size={20} /><h3 className="font-display font-black italic uppercase text-white">{a.name}</h3></div>
              {a.description && <p className="text-xs text-prata/60 mt-0.5">{a.description}</p>}
              {sponsor && <p className="text-xs text-prata/60 mt-1">Oferecimento: <span className="text-white">{sponsor.name}</span></p>}
              {w || a.winner_text ? (
                <div className="mt-3 flex items-center gap-3">
                  {w && <Avatar player={w} size={44} ring="#F5C542" />}
                  <div><p className="text-[11px] uppercase tracking-widest text-amber-300">Vencedor</p>
                    {w ? <Link to={`/jogador/${w.id}`} className="text-white font-semibold">{w.name}</Link> : <span className="text-white font-semibold">{a.winner_text}</span>}
                    {wt && <p className="text-xs text-prata/60 flex items-center gap-1"><Crest team={wt} size={12} />{wt.name}</p>}
                  </div>
                </div>
              ) : <p className="text-sm text-prata/60 mt-3">A definir</p>}
              {cands.length > 0 && <div className="mt-3"><p className="text-[11px] uppercase tracking-widest text-prata/50 mb-1">Candidatos</p><div className="flex flex-wrap gap-2">{cands.map((c) => <Link key={c.id} to={`/jogador/${c.id}`} className="flex items-center gap-1.5 text-sm text-white bg-ink rounded-full pr-3"><Avatar player={c} size={24} />{c.name}</Link>)}</div></div>}
              {a.video_url && (yt ? <iframe className="w-full aspect-video rounded-xl mt-3" src={`https://www.youtube.com/embed/${yt}`} title={a.name} allowFullScreen /> : <a className="text-violeta text-sm mt-3 inline-block" href={a.video_url} target="_blank" rel="noreferrer">Ver vídeo</a>)}
            </div>
          </Card>
        )
      })}
    </div>
  )
}

export default function Awards() {
  return <div><PageTitle sub="Prêmios oficiais definidos pela organização.">Premiações</PageTitle><AwardList /></div>
}
