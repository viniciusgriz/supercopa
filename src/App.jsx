import { lazy, Suspense, useEffect, useState } from 'react'
import { HashRouter, Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { BarChart3, CalendarDays, Home as HomeIcon, Menu, Search, Table2, WifiOff, X } from 'lucide-react'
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
import { History, HistoryEdition } from './pages/History'
import Regulation from './pages/Regulation'
import { News, NewsItem } from './pages/News'

const Admin = lazy(() => import('./admin/Admin'))

const SECTIONS = [
  ['/', 'Início'], ['/partidas', 'Partidas'], ['/classificacao', 'Classificação'], ['/mata-mata', 'Mata-mata'],
  ['/estatisticas', 'Estatísticas'], ['/equipes', 'Equipes'], ['/jogadores', 'Jogadores'], ['/premiacoes', 'Premiações'],
  ['/historico', 'Histórico'], ['/regulamento', 'Regulamento'], ['/noticias', 'Mídias e notícias']
]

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
        <Link to="/" className="flex items-center gap-2.5 min-w-0">
          <img src="./logo.png" alt="Supercopa Racha" className="w-9 h-9" />
          <div className="leading-none min-w-0">
            <div className="font-display font-black italic uppercase text-white text-[15px] tracking-tight">Supercopa Racha</div>
            <div className="text-[11px] text-prata/60 truncate">{current?.subtitle || 'Central oficial'}</div>
          </div>
        </Link>
        <div className="ml-auto flex items-center gap-1">
          {!online && <span title="Reconectando" className="text-amber-300 p-2"><WifiOff size={18} /></span>}
          <Link to="/jogadores" aria-label="Buscar jogador" className="p-2 text-prata/80 hover:text-white"><Search size={20} /></Link>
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
          <NavLink to="/partidas" className={cls}><CalendarDays size={22} />Partidas</NavLink>
          <NavLink to="/classificacao" className={cls}><Table2 size={22} />Tabela</NavLink>
          <NavLink to="/estatisticas" className={cls}><BarChart3 size={22} />Stats</NavLink>
          <button onClick={() => setOpen(true)} className={`${item} text-prata/60`}><Menu size={22} />Mais</button>
        </div>
      </nav>
      {open && (
        <div className="md:hidden fixed inset-0 z-50 bg-black/60" onClick={() => setOpen(false)}>
          <div className="absolute bottom-0 inset-x-0 bg-ink border-t border-line rounded-t-3xl p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3">
              <span className="font-display font-black italic uppercase text-white">Menu</span>
              <button onClick={() => setOpen(false)} className="p-1 text-prata"><X /></button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {SECTIONS.slice(1).map(([to, label]) => (
                <Link key={to} to={to} className="bg-card border border-line rounded-xl px-3 py-3 text-sm text-white">{label}</Link>
              ))}
              <Link to="/comparar" className="bg-card border border-line rounded-xl px-3 py-3 text-sm text-white">Comparar jogadores</Link>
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
    <footer className="max-w-5xl mx-auto px-4 pt-10 pb-28 md:pb-10 text-center text-xs text-prata/50 space-y-3">
      <div className="flex justify-center gap-4">
        {s.instagram && <a href={s.instagram} target="_blank" rel="noreferrer" className="hover:text-white">Instagram</a>}
        {s.youtube && <a href={s.youtube} target="_blank" rel="noreferrer" className="hover:text-white">YouTube</a>}
        {s.tiktok && <a href={s.tiktok} target="_blank" rel="noreferrer" className="hover:text-white">TikTok</a>}
      </div>
      <p>Supercopa Racha · central oficial do campeonato</p>
      <Link to="/admin" className="inline-block text-prata/30 hover:text-prata">Organização</Link>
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
