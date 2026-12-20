import { lazy, Suspense, useEffect, useState } from 'react'
import { HashRouter, Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { Award, BarChart3, BookOpen, CalendarDays, GitBranch, History as HistoryIcon, Home as HomeIcon, Lock, Menu, Newspaper, Search, Share2, Shield, Table2, Users, UsersRound, WifiOff, X } from 'lucide-react'
import { DataProvider, useData } from './lib/store'
import { Loading } from './components/ui'
import Home from './pages/Home'
import Matches from './pages/Matches'
import MatchPage from './pages/MatchPage'
import Standings from './pages/Standings'
import Bracket from './pages/Bracket'
import Stats from './pages/Stats'
import { TeamPage, Teams } from './pages/Teams'
import { PlayerPage, Players } from './pages/Players'
import Compare from './pages/Compare'
import Awards from './pages/Awards'
import { History, HistoryEdition, AcervoPlayer } from './pages/History'
import Regulation from './pages/Regulation'
import { News, NewsItem } from './pages/News'

const Admin = lazy(() => import('./admin/Admin'))

const SECTIONS = [
  ['/', 'Início', HomeIcon], ['/partidas', 'Partidas', CalendarDays], ['/classificacao', 'Classificação', Table2], ['/mata-mata', 'Mata-mata', GitBranch],
  ['/estatisticas', 'Estatísticas', BarChart3], ['/equipes', 'Equipes', Shield], ['/jogadores', 'Jogadores', Users], ['/comparar', 'Comparar jogadores', UsersRound],
  ['/premiacoes', 'Premiações', Award], ['/historico', 'Hall da fama', HistoryIcon], ['/regulamento', 'Regulamento', BookOpen], ['/noticias', 'Mídias e notícias', Newspaper]
]

function share() {
  const url = window.location.href
  if (navigator.share) navigator.share({ title: 'Supercopa Racha', url }).catch(() => {})
  else navigator.clipboard?.writeText(url)
}

export function Wordmark({ small }) {
  return (
    <div className="leading-[0.85] font-display font-black italic uppercase text-white tracking-tight">
      <div className={small ? 'text-[15px]' : 'text-[19px]'}>Supercopa</div>
      <div className={`${small ? 'text-[9px]' : 'text-[10px]'} tracking-[0.35em] text-prata/80 pl-0.5`}>Racha</div>
    </div>
  )
}

function ScrollTop() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return null
}

function Header() {
  const { current, online } = useData()
  return (
    <header className="sticky top-0 z-30 bg-midnight/85 backdrop-blur border-b border-line">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center gap-3">
        <Link to="/" className="flex items-center gap-2 min-w-0" aria-label={current?.subtitle || 'Supercopa Racha'}>
          <img src="./logo.png" alt="" className="w-9 h-9" />
          <Wordmark />
        </Link>
        <div className="ml-auto flex items-center gap-2">
          {!online && <span title="Reconectando" className="text-amber-300 p-2"><WifiOff size={18} /></span>}
          <Link to="/jogadores" aria-label="Buscar jogador" className="w-9 h-9 grid place-items-center rounded-full bg-white/5 border border-white/10 text-prata hover:text-white"><Search size={17} /></Link>
          <button onClick={share} aria-label="Compartilhar" className="w-9 h-9 grid place-items-center rounded-full bg-white/5 border border-white/10 text-prata hover:text-white"><Share2 size={16} /></button>
        </div>
      </div>
      <nav className="hidden md:block border-t border-line/60">
        <div className="max-w-5xl mx-auto px-2 flex gap-1 overflow-x-auto no-scrollbar">
          {SECTIONS.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `px-3 py-2.5 text-sm whitespace-nowrap border-b-2 ${isActive ? 'border-violeta text-white' : 'border-transparent text-prata/70 hover:text-white'}`}>{label}</NavLink>
          ))}
        </div>
      </nav>
    </header>
  )
}

function BottomNav() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => setOpen(false), [pathname])
  const item = 'flex flex-col items-center gap-0.5 text-[10px] py-2 flex-1'
  const cls = ({ isActive }) => `${item} ${isActive ? 'text-white' : 'text-prata/60'}`
  return (
    <>
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-midnight/95 backdrop-blur border-t border-line pb-[env(safe-area-inset-bottom)]">
        <div className="flex">
          <NavLink to="/" end className={cls}><HomeIcon size={22} />Início</NavLink>
          <NavLink to="/partidas" className={cls}><CalendarDays size={22} />Jogos</NavLink>
          <NavLink to="/classificacao" className={cls}><Table2 size={22} />Tabela</NavLink>
          <NavLink to="/estatisticas" className={cls}><BarChart3 size={22} />Estatísticas</NavLink>
          <button onClick={() => setOpen(true)} className={`${item} text-prata/60`}><Menu size={22} />Mais</button>
        </div>
      </nav>
      {open && (
        <div className="md:hidden fixed inset-0 z-50 bg-black/60" onClick={() => setOpen(false)}>
          <div className="absolute bottom-0 inset-x-0 bg-ink border-t border-line rounded-t-3xl p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-white font-semibold text-lg">Mais opções</span>
              <button onClick={() => setOpen(false)} className="p-1 text-prata"><X /></button>
            </div>
            <div className="max-h-[65vh] overflow-y-auto -mx-2">
              {SECTIONS.map(([to, label, Icon]) => (
                <Link key={to} to={to} className={`flex items-center gap-3 px-3 py-3 rounded-xl text-[15px] ${pathname === to ? 'bg-white/5 text-white' : 'text-prata/90'}`}><Icon size={18} className="text-prata/60" />{label}</Link>
              ))}
              <Link to="/admin" className="flex items-center gap-3 px-3 py-3 rounded-xl text-[15px] text-prata/90"><Lock size={18} className="text-prata/60" />Organização</Link>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

function Footer() {
  const { settings } = useData()
  const s = settings.social || {}
  return (
    <footer className="max-w-5xl mx-auto px-4 pt-10 pb-28 md:pb-10 text-sm text-prata/60">
      <div className="border-t border-line/60 pt-6 flex items-center gap-3">
        <img src="./logo.png" alt="" className="w-9 h-9" /><Wordmark small />
        <Link to="/admin" className="ml-auto flex items-center gap-1.5 text-prata/60 hover:text-white"><Lock size={14} />Organização</Link>
      </div>
      <div className="flex gap-5 mt-4">
        {s.instagram && <a href={s.instagram} target="_blank" rel="noreferrer" className="hover:text-white">Instagram</a>}
        {s.youtube && <a href={s.youtube} target="_blank" rel="noreferrer" className="hover:text-white">YouTube</a>}
        {s.tiktok && <a href={s.tiktok} target="_blank" rel="noreferrer" className="hover:text-white">TikTok</a>}
      </div>
    </footer>
  )
}

function Shell() {
  const { status, reload } = useData()
  const { pathname } = useLocation()
  if (pathname.startsWith('/admin')) {
    return <Suspense fallback={<Loading />}><Routes><Route path="/admin/*" element={<Admin />} /></Routes></Suspense>
  }
  return (
    <div className="min-h-screen">
      <Header />
      <main className="max-w-5xl mx-auto px-4 pt-5">
        {status === 'loading' ? <Loading /> : status === 'error' ? (
          <div className="text-center py-20 text-prata">
            <p>Não foi possível carregar os dados agora.</p>
            <button onClick={reload} className="mt-4 px-4 py-2 rounded-full bg-eletrico text-white">Tentar de novo</button>
          </div>
        ) : (
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/partidas" element={<Matches />} />
            <Route path="/partida/:id" element={<MatchPage />} />
            <Route path="/classificacao" element={<Standings />} />
            <Route path="/mata-mata" element={<Bracket />} />
            <Route path="/estatisticas" element={<Stats />} />
            <Route path="/equipes" element={<Teams />} />
            <Route path="/equipe/:id" element={<TeamPage />} />
            <Route path="/jogadores" element={<Players />} />
            <Route path="/jogador/:id" element={<PlayerPage />} />
            <Route path="/comparar" element={<Compare />} />
            <Route path="/premiacoes" element={<Awards />} />
            <Route path="/historico" element={<History />} />
            <Route path="/historico/:id" element={<HistoryEdition />} />
            <Route path="/acervo/:slug" element={<AcervoPlayer />} />
            <Route path="/regulamento" element={<Regulation />} />
            <Route path="/noticias" element={<News />} />
            <Route path="/noticia/:id" element={<NewsItem />} />
            <Route path="*" element={<div className="py-20 text-center text-prata">Página não encontrada. <Link className="text-violeta" to="/">Voltar ao início</Link></div>} />
          </Routes>
        )}
      </main>
      <Footer />
      <BottomNav />
    </div>
  )
}

export default function App() {
  return (
    <DataProvider>
      <HashRouter>
        <ScrollTop />
        <Shell />
      </HashRouter>
    </DataProvider>
  )
}
