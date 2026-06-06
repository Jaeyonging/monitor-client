import { useState, useEffect } from 'react'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { Cpu, MemoryStick, HardDrive, Clock, Wifi, WifiOff } from 'lucide-react'
import { getMetricsHistory } from '../../api'
import type { SystemMetrics, MetricsHistory } from '../../types'

function formatBytes(bytes: number) {
  const gb = bytes / 1024 ** 3
  if (gb >= 1) return `${gb.toFixed(1)} GB`
  return `${Math.round(bytes / 1024 ** 2)} MB`
}

function formatUptime(s: number) {
  const d = Math.floor(s / 86400)
  const h = Math.floor((s % 86400) / 3600)
  const m = Math.floor((s % 3600) / 60)
  if (d > 0) return `${d}일 ${h}시간 ${m}분`
  if (h > 0) return `${h}시간 ${m}분`
  return `${m}분`
}

function formatNetSpeed(bps: number) {
  if (bps >= 1024 * 1024) return `${(bps / 1024 / 1024).toFixed(1)} MB/s`
  if (bps >= 1024) return `${(bps / 1024).toFixed(0)} KB/s`
  return `${bps} B/s`
}

function getColor(pct: number) {
  if (pct >= 90) return '#ef4444'
  if (pct >= 70) return '#f59e0b'
  return '#10b981'
}

const tooltipStyle = {
  backgroundColor: '#1e293b',
  border: '1px solid #334155',
  borderRadius: '8px',
  color: '#e2e8f0',
  fontSize: 12,
}

const TIME_RANGES = [
  { label: '15분', limit: 15 },
  { label: '30분', limit: 30 },
  { label: '1시간', limit: 60 },
  { label: '3시간', limit: 180 },
  { label: '6시간', limit: 360 },
  { label: '24시간', limit: 1440 },
]

export default function Dashboard() {
  const [metrics, setMetrics] = useState<SystemMetrics | null>(null)
  const [history, setHistory] = useState<MetricsHistory[]>([])
  const [connected, setConnected] = useState(false)
  const [range, setRange] = useState(60)

  useEffect(() => {
    const token = localStorage.getItem('monitor_token')
    const es = new EventSource(`/api/metrics/stream?token=${encodeURIComponent(token || '')}`)
    es.onopen = () => setConnected(true)
    es.onmessage = (e) => {
      try { setMetrics(JSON.parse(e.data)); setConnected(true) } catch {}
    }
    es.onerror = () => setConnected(false)
    return () => es.close()
  }, [])

  useEffect(() => {
    const fetch = async () => {
      const res = await getMetricsHistory(range)
      setHistory(res.data)
    }
    fetch()
    const id = setInterval(fetch, 60000)
    return () => clearInterval(id)
  }, [range])

  const chartData = history.map(h => ({
    time: new Date(h.recorded_at).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
    cpu: Math.round(h.cpu_load * 10) / 10,
    mem: Math.round((h.mem_used / h.mem_total) * 1000) / 10,
  }))

  const mainDisk = metrics?.disk.find(d => d.mount === '/') || metrics?.disk[0]
  const rangeLabel = TIME_RANGES.find(r => r.limit === range)?.label ?? '1시간'

  return (
    <div className="p-4 lg:p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-slate-100">대시보드</h1>
          <p className="text-slate-500 text-sm mt-1">시스템 리소스 현황</p>
        </div>
        <div className={`flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full ${
          connected ? 'bg-emerald-400/10 text-emerald-400' : 'bg-slate-700 text-slate-400'
        }`}>
          {connected ? <><Wifi size={12} /> 실시간</> : <><WifiOff size={12} /> 연결 중...</>}
        </div>
      </div>

      {/* 요약 카드 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4 mb-5">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <Cpu size={15} className="text-slate-400" />
            <span className="text-slate-400 text-xs font-medium uppercase tracking-wider">CPU</span>
          </div>
          <div className="text-3xl font-bold text-slate-100 tabular-nums">{metrics?.cpu.load ?? '–'}<span className="text-lg">%</span></div>
          <div className="mt-2 h-1.5 bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full rounded-full transition-all duration-700" style={{ width: `${metrics?.cpu.load ?? 0}%`, background: getColor(metrics?.cpu.load ?? 0) }} />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <MemoryStick size={15} className="text-slate-400" />
            <span className="text-slate-400 text-xs font-medium uppercase tracking-wider">메모리</span>
          </div>
          <div className="text-3xl font-bold text-slate-100 tabular-nums">{metrics?.memory.percent ?? '–'}<span className="text-lg">%</span></div>
          <div className="text-slate-500 text-xs mt-1">
            {metrics ? `${formatBytes(metrics.memory.used)} / ${formatBytes(metrics.memory.total)}` : '–'}
          </div>
          <div className="mt-2 h-1.5 bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full rounded-full transition-all duration-700" style={{ width: `${metrics?.memory.percent ?? 0}%`, background: getColor(metrics?.memory.percent ?? 0) }} />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <HardDrive size={15} className="text-slate-400" />
            <span className="text-slate-400 text-xs font-medium uppercase tracking-wider">디스크</span>
          </div>
          <div className="text-3xl font-bold text-slate-100 tabular-nums">{mainDisk?.percent ?? '–'}<span className="text-lg">%</span></div>
          <div className="text-slate-500 text-xs mt-1">
            {mainDisk ? `${formatBytes(mainDisk.used)} / ${formatBytes(mainDisk.size)}` : '–'}
          </div>
          <div className="mt-2 h-1.5 bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full rounded-full transition-all duration-700" style={{ width: `${mainDisk?.percent ?? 0}%`, background: getColor(mainDisk?.percent ?? 0) }} />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <Clock size={15} className="text-slate-400" />
            <span className="text-slate-400 text-xs font-medium uppercase tracking-wider">업타임</span>
          </div>
          <div className="text-lg font-bold text-slate-100 leading-tight">
            {metrics ? formatUptime(metrics.uptime) : '–'}
          </div>
        </div>
      </div>

      {/* 차트 시간 범위 선택 */}
      <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
        <p className="text-slate-400 text-xs font-medium uppercase tracking-wider">리소스 히스토리</p>
        <div className="flex items-center gap-1">
          {TIME_RANGES.map(({ label, limit }) => (
            <button
              key={limit}
              onClick={() => setRange(limit)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                range === limit
                  ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30'
                  : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* 차트 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-5">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <p className="text-slate-400 text-xs font-medium uppercase tracking-wider mb-4">
            CPU 사용률 ({rangeLabel})
          </p>
          <ResponsiveContainer width="100%" height={160}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="cpuGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="time" tick={{ fill: '#64748b', fontSize: 11 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} tickLine={false} axisLine={false} domain={[0, 100]} unit="%" width={36} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`${v}%`, 'CPU']} />
              <Area type="monotone" dataKey="cpu" stroke="#6366f1" fill="url(#cpuGrad)" strokeWidth={2} dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <p className="text-slate-400 text-xs font-medium uppercase tracking-wider mb-4">
            메모리 사용률 ({rangeLabel})
          </p>
          <ResponsiveContainer width="100%" height={160}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="memGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="time" tick={{ fill: '#64748b', fontSize: 11 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} tickLine={false} axisLine={false} domain={[0, 100]} unit="%" width={36} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`${v}%`, '메모리']} />
              <Area type="monotone" dataKey="mem" stroke="#10b981" fill="url(#memGrad)" strokeWidth={2} dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 네트워크 + 디스크 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <p className="text-slate-400 text-xs font-medium uppercase tracking-wider mb-3">네트워크</p>
          {metrics?.network.length ? (
            <div className="space-y-2">
              {metrics.network.map(n => (
                <div key={n.iface} className="flex items-center justify-between py-1">
                  <span className="text-slate-400 text-sm font-mono">{n.iface}</span>
                  <div className="flex gap-4 text-sm tabular-nums">
                    <span className="text-emerald-400">↓ {formatNetSpeed(n.rx_sec)}</span>
                    <span className="text-indigo-400">↑ {formatNetSpeed(n.tx_sec)}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-600 text-sm">데이터 없음</p>
          )}
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <p className="text-slate-400 text-xs font-medium uppercase tracking-wider mb-3">디스크 전체</p>
          {metrics?.disk.length ? (
            <div className="space-y-2.5">
              {metrics.disk.map(d => (
                <div key={d.mount}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-slate-400 font-mono">{d.mount}</span>
                    <span className="text-slate-500 text-xs tabular-nums">{formatBytes(d.used)} / {formatBytes(d.size)}</span>
                  </div>
                  <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-700" style={{ width: `${d.percent}%`, background: getColor(d.percent) }} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-600 text-sm">데이터 없음</p>
          )}
        </div>
      </div>
    </div>
  )
}
