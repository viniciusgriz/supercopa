import { CirclePlay } from 'lucide-react'
import { useData } from '../lib/store'
import { youtubeId } from '../lib/format'
import { SectionTitle } from '../components/ui'

const TIER = { ultimate: 'Naming rights', master: 'Patrocínio master', gold: 'Gold', silver: 'Silver', bronze: 'Bronze', partner: 'Parceiros oficiais' }
const ORDER = ['ultimate', 'master', 'gold', 'silver', 'bronze', 'partner']

export function SponsorWall({ editionId, title = 'Patrocinadores oficiais' }) {
  const { data } = useData()
  const list = data.sponsors.filter((s) => s.active && (!s.edition_id || s.edition_id === editionId))
  if (!list.length) return null
  return (
    <section>
      <SectionTitle>{title}</SectionTitle>
      <div className="space-y-4">
        {ORDER.map((tier) => {
          const items = list.filter((s) => s.tier === tier).sort((a, b) => a.sort - b.sort)
          if (!items.length) return null
          const big = tier === 'ultimate' || tier === 'master'
          return (
            <div key={tier}>
              <p className="text-[11px] uppercase tracking-widest text-prata/50 mb-2">{TIER[tier]}</p>
              <div className={`grid gap-2 ${big ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-3 sm:grid-cols-5'}`}>
                {items.map((s) => {
                  const inner = s.logo_url
                    ? <img src={s.logo_url} alt={s.name} className={`mx-auto object-contain ${big ? 'h-16' : 'h-10'}`} loading="lazy" />
                    : <span className={`text-white font-semibold ${big ? 'text-lg' : 'text-xs'}`}>{s.name}</span>
                  const cls = `bg-white/[0.04] border border-line rounded-xl grid place-items-center text-center ${big ? 'p-5' : 'p-3'} min-h-[64px]`
                  return s.link_url ? <a key={s.id} href={s.link_url} target="_blank" rel="noreferrer" className={cls}>{inner}</a> : <div key={s.id} className={cls}>{inner}</div>
                })}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

// Transmissão do campeonato: ligada e desligada no painel (Edição > Transmissão ao vivo)
export function LiveStream() {
  const { settings } = useData()
  const t = settings.transmissao
  if (!t?.on || !t.url) return null
  const yt = youtubeId(t.url)
  return (
    <section className="panel live-card overflow-hidden">
      {yt && <iframe className="w-full aspect-video block" src={`https://www.youtube.com/embed/${yt}`} title="Transmissão ao vivo da Supercopa" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />}
      <a href={t.url} target="_blank" rel="noreferrer" className="flex items-center gap-2 px-4 py-3.5 text-white font-semibold"><CirclePlay size={20} className="text-red-500" />{yt ? 'Abrir a transmissão no aplicativo' : 'Assistir à transmissão ao vivo'}</a>
    </section>
  )
}

// Texto simples com "## título" e "- item"
export function RichText({ text = '' }) {
  const blocks = []
  let list = null
  for (const raw of text.split('\n')) {
    const line = raw.trimEnd()
    if (line.startsWith('- ')) { (list ||= []).push(line.slice(2)); continue }
    if (list) { blocks.push(<ul key={blocks.length}>{list.map((l, i) => <li key={i}>{l}</li>)}</ul>); list = null }
    if (!line.trim()) continue
    if (line.startsWith('## ')) blocks.push(<h2 key={blocks.length}>{line.slice(3)}</h2>)
    else blocks.push(<p key={blocks.length}>{line}</p>)
  }
  if (list) blocks.push(<ul key={blocks.length}>{list.map((l, i) => <li key={i}>{l}</li>)}</ul>)
  return <div className="prose-sc text-prata/90">{blocks}</div>
}
