import { useState } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import {
  RotateCw,
  LayoutDashboard, Cpu, HeartPulse, FileText, LogOut, Server, Menu, X,
  FolderOpen, Shield, BarChart2, Info, Database, ShieldCheck, Clock,
  Bell, Settings, Terminal, Network, type LucideIcon
} from 'lucide-react'
import { useAuthStore } from '../../store/authStore'

type NavItem = { to: string; icon: LucideIcon; label: string }
type NavGroup = { label: string; items: NavItem[] }

const navGroups: NavGroup[] = [
  {
    label: '모니터링',
    items: [
      { to: '/dashboard', icon: LayoutDashboard, label: '대시보드' },
      { to: '/dashboard/services', icon: Cpu, label: '프로세스' },
      { to: '/dashboard/healthcheck', icon: HeartPulse, label: '헬스체크' },
      { to: '/dashboard/pm2', icon: RotateCw, label: 'PM2 감시' },
      { to: '/dashboard/sysinfo', icon: Info, label: '시스템 정보' },
    ],
  },
  {
    label: '인프라',
    items: [
      { to: '/dashboard/database', icon: Database, label: 'DB 모니터링' },
      { to: '/dashboard/security', icon: Shield, label: '보안' },
      { to: '/dashboard/ssl', icon: ShieldCheck, label: 'SSL 인증서' },
      { to: '/dashboard/ports', icon: Network, label: '포트 관리' },
      { to: '/dashboard/cron', icon: Clock, label: '크론 작업' },
    ],
  },
  {
    label: '도구',
    items: [
      { to: '/dashboard/logs', icon: FileText, label: '로그 뷰어' },
      { to: '/dashboard/files', icon: FolderOpen, label: '파일 탐색기' },
      { to: '/dashboard/terminal', icon: Terminal, label: '터미널' },
    ],
  },
  {
    label: '분석 / 설정',
    items: [
      { to: '/dashboard/analytics', icon: BarChart2, label: '방문 통계' },
      { to: '/dashboard/alerts', icon: Bell, label: '알람' },
      { to: '/dashboard/settings', icon: Settings, label: '설정' },
    ],
  },
]

export default function Layout() {
  const { email, logout } = useAuthStore()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  function handleLogout() {
    logout()
    navigate('/')
  }

  function closeSidebar() {
    setSidebarOpen(false)
  }

  return (
    <div className="flex min-h-screen bg-slate-950">
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/60 z-20 lg:hidden" onClick={closeSidebar} />
      )}

      <aside className={`fixed top-0 left-0 h-screen w-56 bg-slate-900 border-r border-slate-800 flex flex-col z-30 transition-transform duration-200 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="px-4 py-4 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Server size={16} className="text-indigo-400" />
            <span className="text-slate-100 font-semibold text-[14px]">Server Monitor</span>
          </div>
          <button onClick={closeSidebar} className="lg:hidden text-slate-500 hover:text-slate-100 transition-colors">
            <X size={16} />
          </button>
        </div>

        <nav className="flex-1 px-2 py-2 flex flex-col gap-0 overflow-y-auto">
          {navGroups.map(group => (
            <div key={group.label} className="mb-1">
              <p className="text-slate-700 text-[10px] font-medium uppercase tracking-wider px-3 py-1.5">{group.label}</p>
              {group.items.map(({ to, icon: Icon, label }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={to === '/dashboard'}
                    onClick={closeSidebar}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] transition-colors ${isActive ? 'bg-indigo-500/15 text-indigo-400 font-medium' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'}`
                    }
                  >
                    <Icon size={15} />
                    {label}
                  </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="px-3 py-3 border-t border-slate-800 shrink-0">
          <p className="text-slate-600 text-xs px-2 py-1 truncate">{email}</p>
          <button
            onClick={handleLogout}
            className="mt-1 w-full flex items-center gap-2 px-3 py-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-100 text-[13px] transition-colors"
          >
            <LogOut size={14} />
            로그아웃
          </button>
        </div>
      </aside>

      <header className="lg:hidden fixed top-0 left-0 right-0 h-14 bg-slate-900 border-b border-slate-800 flex items-center px-4 z-10">
        <button onClick={() => setSidebarOpen(true)} className="text-slate-400 hover:text-slate-100 transition-colors p-1">
          <Menu size={22} />
        </button>
        <div className="flex items-center gap-2 ml-3">
          <Server size={16} className="text-indigo-400" />
          <span className="text-slate-100 font-semibold text-[15px]">Server Monitor</span>
        </div>
      </header>

      <main className="flex-1 min-w-0 min-h-screen lg:ml-56 pt-14 lg:pt-0">
        <Outlet />
      </main>
    </div>
  )
}
