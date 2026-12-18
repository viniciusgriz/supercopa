import { useEffect, useState } from 'react'
import { Link, NavLink, Route, Routes } from 'react-router-dom'
import { ExternalLink, LogOut } from 'lucide-react'
import { MOCK, supabase } from '../lib/supabase'
import { useData, useEdition } from '../lib/store'
import { isDone, isLive, matchOrder, PHASE_SHORT } from '../lib/compute'
import { Card, Loading, MatchRow } from '../components/ui'
import { ToastProvider } from './kit'
import LiveControl from './Live'
import { AuditLog, EditionEditor, HistoryEditor, MediaEditor, NewsEditor, PlayersEditor, ScheduleEditor, SelectionsEditor, AwardsEditor, SponsorsEditor, TeamsEditor } from './Editors'

const NAV = [['', 'Jogos'], ['equipes', 'Equipes'], ['jogadores', 'Jogadores'], ['agenda', 'Agenda'], ['selecao', 'Seleção'], ['premios', 'Prêmios'],
  ['patrocinio', 'Patrocínio'], ['noticias', 'Notícias'], ['midia', 'Mídia'], ['edicao', 'Edição'], ['historico', 'Histórico'], ['alteracoes', 'Alterações']]

function Login() {
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const go = async (e) => {
    e.preventDefault(); setBusy(true); setErr('')
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: pw })
    setBusy(false)
    if (error) setErr(error.message === 'Invalid login credentials' ? 'E-mail ou senha incorretos.' : error.message)
  }
  return (
    <div className="min-h-screen grid place-items-center px-5">
      <form onSubmit={go} className="w-full max-w-sm space-y-4">
        <img src="./logo.png" alt="" className="w-20 h-20 mx-auto" />
        <h1 className="text-center font-display font-black italic uppercase text-white text-xl">Painel da organização</h1>
        <input type="email" autoComplete="username" placeholder="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input type="password" autoComplete="current-password" placeholder="Senha" value={pw} onChange={(e) => setPw(e.target.value)} required />
        {err && <p className="text-red-300 text-sm">{err}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
        <Link to="/" className="block text-center text-sm text-prata/60">Voltar ao site</Link>
      </form>
    </div>
  )
}

function ChangePassword({ forced, onDone }) {
  const [a, setA] = useState(''), [b, setB] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const go = async (e) => {
    e.preventDefault()
    if (a.length < 8) return setErr('Use pelo menos 8 caracteres.')
    if (a !== b) return setErr('As senhas não são iguais.')
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password: a, data: { must_change_password: false } })
    setBusy(false)
    if (error) return setErr(error.message)
    onDone()
  }
  return (
    <div className="min-h-screen grid place-items-center px-5">
      <form onSubmit={go} className="w-full max-w-sm space-y-4">
        <h1 className="font-display font-black italic uppercase text-white text-xl">{forced ? 'Crie sua senha' : 'Trocar senha'}</h1>
        {forced && <p className="text-sm text-prata/80">Primeiro acesso: troque a senha provisória por uma só sua.</p>}
        <input type="password" autoComplete="new-password" placeholder="Nova senha" value={a} onChange={(e) => setA(e.target.value)} />
        <input type="password" autoComplete="new-password" placeholder="Repita a nova senha" value={b} onChange={(e) => setB(e.target.value)} />
        {err && <p className="text-red-300 text-sm">{err}</p>}
        <button className="btn-primary w-full" disabled={busy}>Salvar senha</button>
        {!forced && <button type="button" className="btn-ghost w-full" onClick={onDone}>Cancelar</button>}
      </form>
    </div>
  )
}

function Home() {
  const { matches, events, teamById } = useEdition()
  const sorted = [...matches].sort(matchOrder)
  const groups = [['Ao vivo', sorted.filter(isLive)], ['Próximas', sorted.filter((m) => !isLive(m) && !isDone(m))], ['Encerradas', sorted.filter(isDone).reverse()]]
  return (
    <div className="space-y-6">
      <p className="text-sm text-prata/70">Toque numa partida para abrir o controle: cronômetro, gols, cartões, escalação e craque do jogo.</p>
      {groups.map(([label, list]) => list.length > 0 && (
        <section key={label}>
          <h2 className="text-xs uppercase tracking-widest text-prata/60 mb-2">{label}</h2>
          <Card className="divide-y divide-line/70">
            {list.map((m) => (
              <Link key={m.id} to={`/admin/jogo/${m.id}`} className="block">
                <div className="pointer-events-none"><MatchRow match={m} teamById={teamById} events={events} /></div>
              </Link>
            ))}
          </Card>
        </section>
      ))}
      <p className="text-xs text-prata/50">Fases: {Object.values(PHASE_SHORT).join(' · ')}</p>
    </div>
  )
}

export default function Admin() {
  const { status } = useData()
  const [session, setSession] = useState(MOCK ? { user: { email: 'teste@supercopa', user_metadata: {} } } : undefined)
  const [isAdmin, setIsAdmin] = useState(MOCK ? true : null)
  const [changing, setChanging] = useState(false)

  useEffect(() => {
    if (MOCK) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])
  useEffect(() => {
    if (MOCK || !session) return
    supabase.rpc('is_admin').then(({ data }) => setIsAdmin(!!data))
  }, [session])

  if (session === undefined || status === 'loading') return <Loading />
  if (!session) return <Login />
  if (session.user.user_metadata?.must_change_password) return <ChangePassword forced onDone={() => supabase.auth.refreshSession().then(({ data }) => setSession(data.session))} />
  if (changing) return <ChangePassword onDone={() => setChanging(false)} />
  if (isAdmin === null) return <Loading />
  if (!isAdmin) return (
    <div className="min-h-screen grid place-items-center text-center px-6 text-prata">
      <div><p>O e-mail {session.user.email} não está autorizado no painel.</p><button className="btn-ghost mt-4" onClick={() => supabase.auth.signOut()}>Sair</button></div>
    </div>
  )

  return (
    <ToastProvider>
      <div className="min-h-screen pb-24">
        <header className="sticky top-0 z-30 bg-midnight/90 backdrop-blur border-b border-line">
          <div className="max-w-3xl mx-auto px-4 h-14 flex items-center gap-3">
            <img src="./logo.png" alt="" className="w-8 h-8" />
            <span className="font-display font-black italic uppercase text-white">Painel</span>
            <div className="ml-auto flex items-center gap-1">
              <Link to="/" className="p-2 text-prata/80" aria-label="Ver site"><ExternalLink size={18} /></Link>
              <button className="text-xs text-prata/70 px-2" onClick={() => setChanging(true)}>Senha</button>
              {!MOCK && <button className="p-2 text-prata/80" aria-label="Sair" onClick={() => supabase.auth.signOut()}><LogOut size={18} /></button>}
            </div>
          </div>
          <nav className="max-w-3xl mx-auto px-2 flex gap-1 overflow-x-auto no-scrollbar">
            {NAV.map(([to, label]) => (
              <NavLink key={to} to={`/admin/${to}`} end={to === ''} className={({ isActive }) => `px-3 py-2 text-sm whitespace-nowrap border-b-2 ${isActive ? 'border-violeta text-white' : 'border-transparent text-prata/60'}`}>{label}</NavLink>
            ))}
          </nav>
        </header>
        <main className="max-w-3xl mx-auto px-4 pt-5">
          <Routes>
            <Route index element={<Home />} />
            <Route path="jogo/:id" element={<LiveControl />} />
            <Route path="equipes" element={<TeamsEditor />} />
            <Route path="jogadores" element={<PlayersEditor />} />
            <Route path="agenda" element={<ScheduleEditor />} />
            <Route path="selecao" element={<SelectionsEditor />} />
            <Route path="premios" element={<AwardsEditor />} />
            <Route path="patrocinio" element={<SponsorsEditor />} />
            <Route path="noticias" element={<NewsEditor />} />
            <Route path="midia" element={<MediaEditor />} />
            <Route path="edicao" element={<EditionEditor />} />
            <Route path="historico" element={<HistoryEditor />} />
            <Route path="alteracoes" element={<AuditLog />} />
          </Routes>
        </main>
      </div>
    </ToastProvider>
  )
}
