import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import {
  LayoutDashboard, Users, GitBranch, Briefcase, ClipboardList,
  CalendarClock, BarChart3, Settings as SettingsIcon, LogOut, Bell,
} from 'lucide-react'
import { useAuth } from '../auth'
import api from '../api'

const roleLabel: Record<string, string> = {
  admin: 'Администратор',
  recruiter: 'Рекрутер',
  manager: 'Руководитель',
}

const nav = [
  { to: '/', icon: LayoutDashboard, label: 'Главная', end: true },
  { to: '/candidates', icon: Users, label: 'Кандидаты' },
  { to: '/funnel', icon: GitBranch, label: 'Воронка' },
  { to: '/vacancies', icon: Briefcase, label: 'Вакансии' },
  { to: '/requests', icon: ClipboardList, label: 'Заявки на подбор' },
  { to: '/meetings', icon: CalendarClock, label: 'Встречи' },
  { to: '/analytics', icon: BarChart3, label: 'Аналитика' },
  { to: '/settings', icon: SettingsIcon, label: 'Настройки' },
]

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [notifCount, setNotifCount] = useState(0)

  useEffect(() => {
    api.get('/dashboard').then((r) => {
      const m = r.data.metrics
      setNotifCount((m.pending_requests ?? 0) + (m.interviews_today ?? 0))
    }).catch(() => {})
    const iv = setInterval(() => {
      api.get('/dashboard').then((r) => {
        const m = r.data.metrics
        setNotifCount((m.pending_requests ?? 0) + (m.interviews_today ?? 0))
      }).catch(() => {})
    }, 60000)
    return () => clearInterval(iv)
  }, [])

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <aside className="hidden md:flex w-64 flex-col border-r border-slate-200 bg-white">
        <div className="flex items-center gap-2.5 px-5 h-16 border-b border-slate-200">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-brand-600 text-white font-bold">R</div>
          <div className="flex-1">
            <div className="font-semibold leading-tight">RecruitFlow</div>
            <div className="text-[11px] text-slate-400 leading-tight">Alina Group</div>
          </div>
          <NavLink to="/requests" className="relative p-1.5 text-slate-400 hover:text-slate-700" title="Уведомления">
            <Bell size={18} />
            {notifCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-0.5 text-[10px] font-bold text-white">
                {notifCount > 99 ? '99+' : notifCount}
              </span>
            )}
          </NavLink>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {nav.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-50'
                }`
              }
            >
              <n.icon size={18} />
              {n.label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-slate-200 p-3">
          <div className="flex items-center gap-3 px-2 py-2">
            <div className="grid h-9 w-9 place-items-center rounded-full bg-slate-200 text-slate-600 text-sm font-semibold">
              {user?.name?.charAt(0) ?? '?'}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium">{user?.name}</div>
              <div className="text-[11px] text-slate-400">{roleLabel[user?.role ?? '']}</div>
            </div>
            <button onClick={handleLogout} className="btn-ghost p-2" title="Выйти">
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="md:hidden flex items-center justify-between border-b border-slate-200 bg-white px-4 h-14">
          <span className="font-semibold">RecruitFlow</span>
          <button onClick={handleLogout} className="btn-ghost p-2"><LogOut size={16} /></button>
        </header>
        <main className="flex-1 overflow-y-auto p-5 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
