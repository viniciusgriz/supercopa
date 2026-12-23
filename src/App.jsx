import { Component, lazy, Suspense, useEffect, useState } from 'react'
import { HashRouter, Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { Award, BarChart3, BookOpen, CalendarDays, GitBranch, History as HistoryIcon, Home as HomeIcon, Lock, Menu, Newspaper, Search, Share2, Shield, Table2, Tv, Users, UsersRound, WifiOff } from 'lucide-react'
import { DataProvider, useData } from './lib/store'
import { Loading } from './components/ui'
import { Sheet, useSlider } from './components/motion'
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
import TV from './pages/TV'

const Placar = lazy(() => import('./pages/Placar'))
const Admin = lazy(() => import('./admin/Admin'))

// Se uma tela quebrar, só ela mostra o aviso: o resto do site continua de pé.
class Seguro extends Component {
  state = { erro: null }
  static getDerivedStateFromError(erro) { return { erro } }
  componentDidCatch(erro) { console.error(erro) }
  render() {
    if (!this.state.erro) return this.props.children
    if (this.props.mudo) return null
    return (
      <div className="text-center py-20 text-prata">
        <p>Essa tela não abriu direito.</p>
        <button onClick={() => window.location.reload()} className="mt-4 px-4 py-2 rounded-full bg-eletrico text-white">Recarregar</button>
      </div>
    )
  }
}

const SECTIONS = [
  ['/', 'Início', HomeIcon], ['/partidas', 'Partidas', CalendarDays], ['/tv', 'Supercopa TV', Tv], ['/classificacao', 'Classificação', Table2], ['/mata-mata', 'Mata-mata', GitBranch],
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
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const f = () => setScrolled(window.scrollY > 6)
    f(); window.addEventListener('scroll', f, { passive: true })
    return () => window.removeEventListener('scroll', f)
  }, [])
  return (
    <header className={`sticky top-0 z-30 backdrop-blur-xl border-b transition-[background-color,border-color,box-shadow] duration-300 ${scrolled ? 'bg-midnight/80 border-line shadow-[0_10px_30px_-18px_rgba(66,56,209,.7)]' : 'bg-midnight/40 border-transparent'}`}>
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center gap-3">
        <Link to="/" className="flex items-center gap-2 min-w-0" aria-label={current?.subtitle || 'Supercopa Racha'}>
          <img src="./logo.png" alt="" className="w-9 h-9" />
          <Wordmark />
        </Link>
        <div className="ml-auto flex items-center gap-2">
          {!online && <span title="Reconectando" className="text-amber-300 p-2"><WifiOff size={18} /></span>}
          <Link to="/jogadores" aria-label="Buscar jogador" className="press w-9 h-9 grid place-items-center rounded-full bg-white/5 border border-white/10 text-prata hover:text-white"><Search size={17} /></Link>
          <button onClick={share} aria-label="Compartilhar" className="press w-9 h-9 grid place-items-center rounded-full bg-white/5 border border-white/10 text-prata hover:text-white"><Share2 size={16} /></button>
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

const TABS = [['/', 'Início', HomeIcon], ['/partidas', 'Jogos', CalendarDays], ['/classificacao', 'Tabela', Table2], ['/estatisticas', 'Estatísticas', BarChart3]]

function BottomNav() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => setOpen(false), [pathname])
  const activeTab = TABS.find(([to]) => (to === '/' ? pathname === '/' : pathname.startsWith(to)))?.[0] || (open ? 'mais' : '')
  const [wrap, box] = useSlider(activeTab)
  const item = 'relative z-[1] flex flex-col items-center gap-0.5 text-[10px] py-2 flex-1 transition-colors duration-300'
  return (
    <>
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-midnight/85 backdrop-blur-xl border-t border-line pb-[env(safe-area-inset-bottom)]">
        <div ref={wrap} className="relative flex px-1">
          {box && <span aria-hidden className="absolute top-1 bottom-1 rounded-2xl bg-white/[0.07] border border-white/10 transition-all duration-300 ease-[cubic-bezier(.2,.8,.2,1)]" style={{ left: box.left + 6, width: box.width - 12 }} />}
          {box && <span aria-hidden className="absolute top-0 h-[2px] rounded-full bg-violeta shadow-[0_0_10px_rgba(120,103,232,.9)] transition-all duration-300 ease-[cubic-bezier(.2,.8,.2,1)]" style={{ left: box.left + box.width / 2 - 12, width: 24 }} />}
          {TABS.map(([to, label, Icon]) => (
            <NavLink key={to} to={to} end={to === '/'} data-active={activeTab === to} className={({ isActive }) => `${item} ${isActive ? 'text-white' : 'text-prata/60'}`}>
              {({ isActive }) => <><Icon size={22} strokeWidth={isActive ? 2.3 : 1.8} className={`transition-transform duration-300 ${isActive ? '-translate-y-px scale-110' : ''}`} />{label}</>}
            </NavLink>
          ))}
          <button onClick={() => setOpen(true)} data-active={activeTab === 'mais'} className={`${item} ${open ? 'text-white' : 'text-prata/60'}`}><Menu size={22} />Mais</button>
        </div>
      </nav>
      <Sheet open={open} onClose={() => setOpen(false)} title="Mais opções">
        <div className="stagger">
          {[...SECTIONS, ['/admin', 'Organização', Lock]].map(([to, label, Icon], i) => (
            <Link key={to} to={to} style={{ '--i': i }} className={`press flex items-center gap-3 px-3 py-3 rounded-xl text-[15px] ${pathname === to ? 'bg-violeta/15 text-white font-semibold' : 'text-prata/90 hover:bg-white/5'}`}>
              <span className={`w-9 h-9 rounded-xl grid place-items-center ${pathname === to ? 'bg-violeta/25 text-white' : 'bg-white/5 text-prata/70'}`}><Icon size={18} /></span>{label}
            </Link>
          ))}
        </div>
      </Sheet>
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
  if (pathname.startsWith('/placar')) return <Seguro mudo><Suspense fallback={null}><Placar /></Suspense></Seguro>
  if (pathname.startsWith('/admin')) {
    return <Seguro><Suspense fallback={<Loading />}><Routes><Route path="/admin/*" element={<Admin />} /></Routes></Suspense></Seguro>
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
          <div key={pathname} className="route-in">
          <Seguro>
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
            <Route path="/tv" element={<TV />} />
            <Route path="/noticias" element={<News />} />
            <Route path="/noticia/:id" element={<NewsItem />} />
            <Route path="*" element={<div className="py-20 text-center text-prata">Página não encontrada. <Link className="text-violeta" to="/">Voltar ao início</Link></div>} />
          </Routes>
          </Seguro>
          </div>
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
