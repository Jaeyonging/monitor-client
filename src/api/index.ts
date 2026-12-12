import axios from 'axios'
import type {
  SystemMetrics, MetricsHistory, ProcessList, HealthEndpoint, HealthHistory, Pm2Process,
  LogFile, DirListing, SecurityData, AnalyticsSite, AnalyticsData,
  AnalyticsIPDetail, AnalyticsPageDetail,
  SysInfoData, DiskIOData, DbStats, DbTable, DbSchema, QueryResult,
  SslCert, CronJob, AlertRule, AlertHistory, AppSettings,
  Project, PortScanResult, StatusData,
} from '../types'

const api = axios.create({ baseURL: '/api' })

api.interceptors.request.use(config => {
  const token = localStorage.getItem('monitor_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('monitor_token')
      localStorage.removeItem('monitor_email')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export default api

// Auth
export const sendCode = (email: string) =>
  api.post<{ message: string }>('/auth/send-code', { email })

export const verifyCode = (email: string, code: string) =>
  api.post<{ token: string; email: string }>('/auth/verify', { email, code })

// SSE / 웹 터미널 연결용 30초 1회용 티켓
export const getStreamTicket = () =>
  api.post<{ ticket: string }>('/auth/stream-ticket')

// 공개 status (인증 불필요)
export const getPublicStatus = () =>
  api.get<StatusData>('/status')

// Metrics
export const getCurrentMetrics = () =>
  api.get<SystemMetrics>('/metrics/current')

export const getMetricsHistory = (limit = 60) =>
  api.get<MetricsHistory[]>(`/metrics/history?limit=${limit}`)

// Services
export const getServices = () =>
  api.get<ProcessList>('/services')

// Health check
export const getHealthEndpoints = () =>
  api.get<HealthEndpoint[]>('/healthcheck')

export const addHealthEndpoint = (data: Partial<HealthEndpoint>) =>
  api.post<HealthEndpoint>('/healthcheck', data)

export const updateHealthAlert = (id: number, data: Partial<HealthEndpoint>) =>
  api.post<HealthEndpoint>(`/healthcheck/${id}/settings`, data)

export const deleteHealthEndpoint = (id: number) =>
  api.post(`/healthcheck/${id}/delete`)

export const triggerCheck = (id: number) =>
  api.post(`/healthcheck/${id}/check`)

export const getEndpointHistory = (id: number, limit = 50) =>
  api.get<HealthHistory[]>(`/healthcheck/${id}/history?limit=${limit}`)

// Logs
export const getLogFiles = () =>
  api.get<LogFile[]>('/logs')

export const getLogContent = (filePath: string, lines = 200) =>
  api.get<{ lines: string[] }>(`/logs/content?filePath=${encodeURIComponent(filePath)}&lines=${lines}`)

// Files
export const getFiles = (path?: string) =>
  api.get<DirListing>(`/files${path ? `?path=${encodeURIComponent(path)}` : ''}`)

export const getFileContent = (path: string) =>
  api.get<{ content: string; size: number; mtime: string }>(`/files/content?path=${encodeURIComponent(path)}`)

export const createDir = (path: string) =>
  api.post('/files/mkdir', { path })

export const createFile = (path: string) =>
  api.post('/files/touch', { path })

export const requestDeleteFile = (path: string) =>
  api.post<{ message: string; email: string }>('/files/delete-request', { path })

export const confirmDeleteFile = (path: string, code: string) =>
  api.post('/files/delete-confirm', { path, code })

// Security
export const getSecurityData = () =>
  api.get<SecurityData>('/security')

// Analytics
export const getAnalyticsSites = () =>
  api.get<AnalyticsSite[]>('/analytics/sites')

export const getAnalytics = (siteId: string, days = 7) =>
  api.get<AnalyticsData>(`/analytics/${siteId}?days=${days}`)

export const getAnalyticsIPDetail = (siteId: string, ip: string, days = 7) =>
  api.get<AnalyticsIPDetail>(`/analytics/${siteId}/ip-detail?ip=${encodeURIComponent(ip)}&days=${days}`)

export const getAnalyticsPageDetail = (siteId: string, url: string, days = 7) =>
  api.get<AnalyticsPageDetail>(`/analytics/${siteId}/page-detail?url=${encodeURIComponent(url)}&days=${days}`)

// SysInfo
export const getSysInfo = () =>
  api.get<SysInfoData>('/sysinfo')

// Disk I/O
export const getDiskIO = () =>
  api.get<DiskIOData>('/diskio/current')

// Database
export const getDbStats = () =>
  api.get<DbStats>('/database')

export const getDbTables = () =>
  api.get<DbTable[]>('/database/tables')

export const getDbSchema = (db: string, table: string) =>
  api.get<DbSchema>(`/database/schema/${db}/${table}`)

export const runQuery = (sql: string, readonly = true) =>
  api.post<QueryResult>('/database/query', { sql, readonly })

// SSL
export const getSslCerts = () =>
  api.get<SslCert[]>('/ssl')

// Cron
export const getCronJobs = () =>
  api.get<CronJob[]>('/cron')

// Alerts
export const getAlertRules = () =>
  api.get<AlertRule[]>('/alerts/rules')

export const createAlertRule = (data: Partial<AlertRule>) =>
  api.post<AlertRule>('/alerts/rules', data)

export const updateAlertRule = (id: number, data: Partial<AlertRule>) =>
  api.put<AlertRule>(`/alerts/rules/${id}`, data)

export const deleteAlertRule = (id: number) =>
  api.post(`/alerts/rules/${id}/delete`)

export const toggleAlertRule = (id: number) =>
  api.patch<AlertRule>(`/alerts/rules/${id}/toggle`)

export const getAlertHistory = (limit = 50) =>
  api.get<AlertHistory[]>(`/alerts/history?limit=${limit}`)

export const clearAlertHistory = () =>
  api.post('/alerts/history/clear')

// Projects / 포트 관리
export const getProjects = () =>
  api.get<Project[]>('/projects')

export const scanPorts = () =>
  api.get<PortScanResult>('/projects/scan')

export const createProject = (data: { name: string; subdomain: string; port: number; description?: string }) =>
  api.post<Project & { warning?: string }>('/projects', data)

export const applyProject = (id: number) =>
  api.post<{ message: string; output: string }>(`/projects/${id}/apply`)

export const deleteProject = (id: number) =>
  api.post<{ message: string; warning?: string }>(`/projects/${id}/delete`)

// Settings
export const getSettings = () =>
  api.get<AppSettings>('/settings')

export const saveSettings = (data: Partial<AppSettings>) =>
  api.put<AppSettings>('/settings', data)

// PM2 프로세스 감시
export const getPm2Processes = () =>
  api.get<Pm2Process[]>('/pm2')

export const getPm2ErrorLog = (name: string, lines = 40) =>
  api.get<{ path: string; tail: string }>(`/pm2/${encodeURIComponent(name)}/errorlog?lines=${lines}`)

export const updatePm2Settings = (name: string, data: Partial<Pm2Process>) =>
  api.post<Pm2Process>(`/pm2/${encodeURIComponent(name)}/settings`, data)
