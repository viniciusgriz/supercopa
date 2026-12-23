import { Link, useParams } from 'react-router-dom'
import { Tv } from 'lucide-react'
import { useData } from '../lib/store'
import { fmtDate, youtubeId } from '../lib/format'
import { Card, Empty, PageTitle, SectionTitle } from '../components/ui'
import { RichText } from './parts'

export function News() {
  const { data, current } = useData()
  const list = data.news.filter((n) => n.published).sort((a, b) => (b.pinned - a.pinned) || b.published_at.localeCompare(a.published_at))
  const media = data.media.filter((m) => m.kind === 'foto' && m.edition_id === current?.id).sort((a, b) => a.sort - b.sort)
  return (
    <div className="space-y-8">
      <div>
        <PageTitle>Mídias e notícias</PageTitle>
        <Link to="/tv" className="press flex items-center gap-3 bg-card border border-line rounded-2xl p-4 mb-3 hover:border-violeta text-white font-semibold"><Tv size={20} className="text-violeta" />Ver os vídeos na Supercopa TV</Link>
        {list.length === 0 && <Empty>Nenhuma notícia publicada ainda.</Empty>}
        <div className="grid sm:grid-cols-2 gap-3">
          {list.map((n) => (
            <Link key={n.id} to={`/noticia/${n.id}`} className="block bg-card border border-line rounded-2xl overflow-hidden hover:border-violeta">
              {n.image_url && <img src={n.image_url} alt="" className="w-full aspect-video object-cover" loading="lazy" />}
              <div className="p-4"><p className="text-xs text-prata/60">{fmtDate(n.published_at, { day: '2-digit', month: 'long', year: 'numeric' })}{n.pinned ? ' · destaque' : ''}</p><p className="text-white font-semibold mt-1">{n.title}</p></div>
            </Link>
          ))}
        </div>
      </div>
      {media.length > 0 && (
        <section>
          <SectionTitle>Galeria da edição</SectionTitle>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {media.map((m) => (
              <a key={m.id} href={m.url} target="_blank" rel="noreferrer"><img src={m.url} alt={m.caption || ''} className="w-full aspect-square object-cover rounded-xl" loading="lazy" /></a>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

export function NewsItem() {
  const { id } = useParams()
  const { data } = useData()
  const n = data.news.find((x) => x.id === id)
  if (!n) return <Empty>Notícia não encontrada.</Empty>
  const yt = youtubeId(n.video_url || '')
  return (
    <article className="space-y-4">
      <Link to="/noticias" className="text-sm text-prata/70">← Notícias</Link>
      <h1 className="font-display font-black italic uppercase text-2xl text-white">{n.title}</h1>
      <p className="text-xs text-prata/60">{fmtDate(n.published_at, { day: '2-digit', month: 'long', year: 'numeric' })}</p>
      {n.image_url && <img src={n.image_url} alt="" className="w-full rounded-2xl" />}
      {yt && <iframe className="w-full aspect-video rounded-2xl" src={`https://www.youtube.com/embed/${yt}`} title={n.title} allowFullScreen />}
      <Card className="p-5"><RichText text={n.body || ''} /></Card>
    </article>
  )
}
