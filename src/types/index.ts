export interface SystemMetrics {
  cpu: { load: number; cores: number[] }
  memory: { total: number; used: number; free: number; percent: number }
  disk: { fs: string; size: number; used: number; percent: number; mount: string }[]
  network: { iface: string; rx_sec: number; tx_sec: number; rx_bytes: number; tx_bytes: number }[]
  uptime: number
}

export interface MetricsHistory {
  cpu_load: number
  mem_used: number
  mem_total: number
  recorded_at: string
}

export interface Process {
  pid: number
  name: string
  cpu: number
  mem: number
  memRss: number
  state: string
  started: string
  command: string
}

export interface ProcessList {
  total: number
  running: number
  sleeping: number
  list: Process[]
}

export interface HealthEndpoint {
  id: number
  name: string
  url: string
  method: string
  expected_status: number
  interval_minutes: number
  last_checked: string | null
  last_status: number | null
  last_response_time: number | null
  is_healthy: boolean | null
  created_at: string
  alerts_enabled: number
  fail_threshold: number
  consecutive_failures: number
  alert_state: 'up' | 'down'
  down_since: string | null
  notify_email: string | null
  last_error: string | null
}

export interface HealthHistory {
  id: number
  endpoint_id: number
  status_code: number | null
  response_time: number | null
  is_healthy: boolean
  error_message: string | null
  checked_at: string
}

export interface LogFile {
  path: string
  name: string
  size: number
  modified: string
}

export interface FileItem {
  name: string
  path: string
  type: 'dir' | 'file'
  size: number
  mtime: string | null
  mode: string
}

export interface DirListing {
  path: string
  root: string
  items: FileItem[]
}

export interface OpenPort {
  port: number
  proto: string
  process: string
  address: string
  pid: number | null
}

export interface RecentLogin {
  user: string
  terminal: string
  from: string
  time: string
}

export interface AnalyticsSite {
  id: string
  name: string
  domain: string
}

export interface DailyStat {
  date: string
  requests: number
  uniqueIPs: number
}

export interface AnalyticsData {
  site: AnalyticsSite
  days: number
  totalRequests: number
  uniqueIPs: number
  dailyStats: DailyStat[]
  statusGroups: Record<string, number>
  statusMap: Record<string, number>
  topPages: { url: string; count: number }[]
  topIPs: { ip: string; count: number }[]
  topAgents: { agent: string; count: number }[]
}

export interface AnalyticsIPDetail {
  ip: string
  totalRequests: number
  topPages: { url: string; count: number }[]
  daily: { date: string; count: number }[]
  agents: string[]
}

export interface AnalyticsPageDetail {
  url: string
  totalRequests: number
  topIPs: { ip: string; count: number }[]
  daily: { date: string; count: number }[]
  statusGroups: Record<string, number>
}

export interface ActiveConnection {
  local: string
  remote: string
  process: string
  pid: number | null
}

export interface FailedLogin {
  time: string
  user: string
  ip: string
  type: string
}

export interface SecurityData {
  openPorts: OpenPort[]
  recentLogins: RecentLogin[]
  failedLogins: number
  failedLoginsList: FailedLogin[]
  activeConnections: number
  activeConnectionsList: ActiveConnection[]
  ufwStatus: string
  fail2banJails: { name: string; banned: number }[]
}

// SysInfo
export interface SysInfoData {
  system: { manufacturer: string; model: string; hostname: string; publicIP: string | null }
  os: { distro: string; release: string; kernel: string; arch: string; uptime: number; bootTime: number }
  cpu: { manufacturer: string; brand: string; speed: number; speedMax: number; cores: number; physicalCores: number; cache: Record<string, number>; temperature: number | null; cores_temp: number[] }
  memory: { total: number; used: number; free: number; swapTotal: number; swapUsed: number; layout: { size: number; type: string; clockSpeed: number; manufacturer: string }[] }
  disk: { fs: string; type: string; size: number; used: number; use: number; mount: string }[]
  network: { iface: string; ip4: string; ip6: string; mac: string; speed: number; type: string; virtual: boolean }[]
}

// Disk I/O
export interface DiskIOData {
  rSec: number
  wSec: number
  rTotal: number
  wTotal: number
}

// Database
export interface DbStats {
  version: string
  uptime: number
  connections: { current: number; running: number; max: number; total: number; aborted: number }
  queries: { total: number; slow: number; select: number; insert: number; update: number; delete: number; slowQueryLog: boolean; longQueryTime: number }
  traffic: { bytesReceived: number; bytesSent: number }
  innodb: { bufferPoolSize: number; bufferHitRate: number }
  databases: { db: string; size_mb: number; table_count: number }[]
  processlist: { id: number; user: string; db: string; command: string; time: number; state: string; info: string | null }[]
}

export interface DbTable {
  db: string
  name: string
  row_count: number
  size_kb: number
  type: string
  engine: string
  create_time: string
  comment: string
}

export interface DbSchema {
  columns: { Field: string; Type: string; Null: string; Key: string; Default: string | null; Extra: string }[]
  indexes: Record<string, string>[]
  createSql: string
}

export interface QueryResult {
  rows: Record<string, unknown>[]
  fields: { name: string; type: number }[]
  count: number
  elapsed: number
  truncated?: boolean
  affectedRows?: number
  message?: string
  error?: string
}

// SSL
export interface SslCert {
  domain: string
  validFrom?: string
  validTo?: string
  daysLeft?: number
  issuer?: string
  subject?: string
  status?: 'ok' | 'warning' | 'critical'
  error?: string
}

// Cron
export interface CronJob {
  schedule: string
  command: string
  source: string
  type: string
  user?: string
}

// Alerts
export interface AlertRule {
  id: number
  name: string
  metric: 'cpu' | 'memory' | 'disk' | 'ssl'
  operator: '>' | '>=' | '<' | '<='
  threshold: number
  cooldown_minutes: number
  notify_email: string | null
  enabled: boolean
  last_triggered: string | null
  created_at: string
}

export interface AlertHistory {
  id: number
  rule_id: number | null
  rule_name: string
  metric: string
  value: number
  threshold: number
  message: string
  notified: boolean
  triggered_at: string
}

// Projects / 포트 관리
export interface Project {
  id: number
  name: string
  subdomain: string
  domain: string
  port: number
  description: string | null
  health_endpoint_id: number | null
  apache_applied: boolean
  apache_enabled: boolean
  listening: boolean
  process: string | null
  pid: number | null
  is_healthy: boolean | null
  last_status: number | null
  last_checked: string | null
  created_at: string
}

export interface ListeningPort {
  port: number
  process: string | null
  pid: number | null
  address: string
}

export interface PortScanResult {
  listening: ListeningPort[]
  suggestedPort: number | null
}

// Settings
export interface AppSettings {
  alert_email: string
  metrics_retention_hours: string
  alert_cooldown_minutes: string
  allowed_emails: string
}

// 공개 status 페이지 (인증 불필요)
export interface StatusIncident {
  start: string
  end: string
  count: number
  reason: string
  // 같은 시간대에 여러 서비스가 함께 실패한 공통 장애의 일부
  common?: boolean
  // 로그인한 경우에만 내려옴
  statusCode?: number | null
  detail?: string | null
}

export interface StatusDay {
  date: string
  uptime: number | null
  total: number
  down: number
  status: 'operational' | 'degraded' | 'partial' | 'down' | 'nodata'
  incidents: StatusIncident[]
}

export interface StatusService {
  id: number
  name: string
  domain: string | null
  status: 'operational' | 'down' | 'unknown'
  responseTime: number | null
  uptime: number | null
  days: StatusDay[]
}

export interface StatusData {
  overall: 'operational' | 'partial_outage' | 'major_outage' | 'unknown'
  days: number
  updatedAt: string
  services: StatusService[]
  commonOutages?: StatusCommonOutage[]
}

// 서비스 여러 개가 같은 시간대에 함께 실패한 구간 (서버, 네트워크 같은 공통 경로 문제로 본다)
export interface StatusCommonOutage {
  date: string
  start: string
  end: string
  services: number
  names: string[]
  count: number
  reason: string
}

export interface Pm2Process {
  name: string
  pm_id: number | null
  status: string | null
  restart_time: number
  pm_uptime: number | null
  memory: number | null
  cpu: number | null
  alerts_enabled: number
  restart_threshold: number
  window_minutes: number
  alert_state: 'ok' | 'crashloop' | 'down'
  state_since: string | null
  notify_email: string | null
  last_checked: string | null
  restarts_in_window: number | null
  restarts_24h: number | null
  uptime_ms: number | null
}
