import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import Layout from '../component/Layout'
import Login from '../pages/Login'
import Status from '../pages/Status'
import Dashboard from '../pages/Dashboard'
import Services from '../pages/Services'
import HealthCheck from '../pages/HealthCheck'
import Pm2 from '../pages/Pm2'
import Logs from '../pages/Logs'
import Files from '../pages/Files'
import Security from '../pages/Security'
import Analytics from '../pages/Analytics'
import SysInfo from '../pages/SysInfo'
import Database from '../pages/Database'
import Ssl from '../pages/Ssl'
import Cron from '../pages/Cron'
import Alerts from '../pages/Alerts'
import Settings from '../pages/Settings'
import Terminal from '../pages/Terminal'
import Ports from '../pages/Ports'

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const token = useAuthStore(s => s.token)
  return token ? <>{children}</> : <Navigate to="/login" replace />
}

export default function AppRoutes() {
  return (
    <Routes>
      {/* 공개 status 페이지 */}
      <Route path="/" element={<Status />} />
      <Route path="/login" element={<Login />} />

      {/* 관리자 (인증 필요) */}
      <Route
        path="/dashboard"
        element={
          <PrivateRoute>
            <Layout />
          </PrivateRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="services" element={<Services />} />
        <Route path="healthcheck" element={<HealthCheck />} />
        <Route path="pm2" element={<Pm2 />} />
        <Route path="logs" element={<Logs />} />
        <Route path="files" element={<Files />} />
        <Route path="security" element={<Security />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="sysinfo" element={<SysInfo />} />
        <Route path="database" element={<Database />} />
        <Route path="ssl" element={<Ssl />} />
        <Route path="ports" element={<Ports />} />
        <Route path="cron" element={<Cron />} />
        <Route path="alerts" element={<Alerts />} />
        <Route path="settings" element={<Settings />} />
        <Route path="terminal" element={<Terminal />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
