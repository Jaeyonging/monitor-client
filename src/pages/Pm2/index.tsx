import { useState, useMemo } from 'react'
import {
  Bell, BellOff, RefreshCw, CheckCircle, XCircle, RotateCw, Wifi, WifiOff,
  ChevronUp, ChevronDown, ChevronsUpDown, FileWarning, X,
} from 'lucide-react'
import { getPm2ErrorLog, updatePm2Settings } from '../../api'
import { useSSE } from '../../hooks/useSSE'
import type { Pm2Process } from '../../types'

type SortKey = 'name' | 'status' | 'restarts_in_window' | 'restarts_24h' | 'restart_time' | 'uptime_ms' | 'memory'
type SortDir = 'asc' | 'desc'

function fmtDuration(ms: number | null) {
  if (ms == null) return '–'
  const m = Math.floor(ms / 60000)
  if (m < 60) return `${m}분`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}시간 ${m % 60}분`
  return `${Math.floor(h / 24)}일 ${h % 24}시간`
}

function fmtMem(bytes: number | null) {
  if (bytes == null) return '–'
  return `${(bytes / 1024 / 1024).toFixed(0)}MB`
}

function StateBadge({ p }: { p: Pm2Process }) {
  if (p.alert_state === 'down') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs bg-red-400/10 text-red-400">
        <XCircle size={11} />중단 {p.status && p.status !== 'online' ? `(${p.status})` : ''}
      </span>
    )
  }
  if (p.alert_state === 'crashloop') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs bg-orange-400/10 text-orange-400">
        <RotateCw size={11} />크래시 루프
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs bg-emerald-400/10 text-emerald-400">
      <CheckCircle size={11} />정상
    </span>
  )
}

function SortIcon({ col, sortKey, sortDir }: { col: SortKey; sortKey: SortKey; sortDir: SortDir }) {
  if (col !== sortKey) return <ChevronsUpDown size={12} className="text-slate-600" />
  return sortDir === 'asc'
    ? <ChevronUp size={12} className="text-indigo-400" />
    : <ChevronDown size={12} className="text-indigo-400" />
}

export default function Pm2() {
  const [procs, setProcs] = useState<Pm2Process[]>([])
  const [sortKey, setSortKey] = useState<SortKey>('name')
  const [sortDir, setSortDir] = useState<SortDir>('asc')
  const [logFor, setLogFor] = useState<string | null>(null)
  const [logText, setLogText] = useState('')
  const [logLoading, setLogLoading] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)

  const connected = useSSE<Pm2Process[]>('/api/pm2/stream', setProcs)

  function handleSort(key: SortKey) {
    if (sortKey === key) setSortDir(d => (d === 'asc' ? 'desc' : 'asc'))
    else { setSortKey(key); setSortDir(key === 'name' ? 'asc' : 'desc') }
  }

  const sorted = useMemo(() => {
    return [...procs].sort((a, b) => {
      const av = a[sortKey] ?? (typeof a[sortKey] === 'number' ? 0 : '')
      const bv = b[sortKey] ?? (typeof b[sortKey] === 'number' ? 0 : '')
      if (typeof av === 'number' && typeof bv === 'number') return sortDir === 'asc' ? av - bv : bv - av
      return sortDir === 'asc'
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av))
    })
  }, [procs, sortKey, sortDir])

  const unhealthy = procs.filter(p => p.alert_state !== 'ok').length
  const restarting = procs.filter(p => (p.restarts_24h ?? 0) > 0).length

  async function toggleAlert(p: Pm2Process) {
    const next = p.alerts_enabled ? 0 : 1
    setProcs(prev => prev.map(x => (x.name === p.name ? { ...x, alerts_enabled: next } : x)))
    await updatePm2Settings(p.name, { alerts_enabled: next })
  }

  async function saveThreshold(name: string, restart_threshold: number, window_minutes: number) {
    setProcs(prev => prev.map(x => (x.name === name ? { ...x, restart_threshold, window_minutes } : x)))
    setEditing(null)
    await updatePm2Settings(name, { restart_threshold, window_minutes })
  }

  async function openLog(name: string) {
    setLogFor(name); setLogLoading(true); setLogText('')
    try {
      const { data } = await getPm2ErrorLog(name, 80)
      setLogText(data.tail || '(에러 로그가 비어 있습니다)')
    } catch {
      setLogText('(로그를 읽을 수 없습니다)')
    } finally {
      setLogLoading(false)
    }
  }

  const cols: { key: SortKey; label: string; cls?: string }[] = [
    { key: 'name', label: '프로세스' },
    { key: 'status', label: '상태' },
    { key: 'restarts_in_window', label: '최근 재시작' },
    { key: 'restarts_24h', label: '24시간' },
    { key: 'restart_time', label: '누적', cls: 'hidden md:table-cell' },
    { key: 'uptime_ms', label: '가동시간', cls: 'hidden lg:table-cell' },
    { key: 'memory', label: '메모리', cls: 'hidden sm:table-cell' },
  ]

  return (
    <div className="p-4 lg:p-6">
      <div className="flex items-start justify-between gap-3 mb-6">
        <div>
          <h1 className="text-xl font-semibold text-slate-100">PM2 감시</h1>
          <p className="text-slate-500 text-sm mt-1">
            재시작이 잦은 프로세스를 잡아낸다. PM2가 즉시 되살리기 때문에 헬스체크로는 보이지 않는다.
          </p>
        </div>
        <div className={`flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full shrink-0 ${
          connected ? 'bg-emerald-400/10 text-emerald-400' : 'bg-slate-700 text-slate-400'
        }`}>
          {connected ? <><Wifi size={12} /> 실시간</> : <><WifiOff size={12} /> 연결 중...</>}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-5">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <p className="text-slate-500 text-xs">감시 중</p>
          <p className="text-slate-100 text-2xl font-semibold mt-1 tabular-nums">{procs.length}</p>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <p className="text-slate-500 text-xs">이상</p>
          <p className={`text-2xl font-semibold mt-1 tabular-nums ${unhealthy ? 'text-red-400' : 'text-slate-100'}`}>{unhealthy}</p>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <p className="text-slate-500 text-xs">24시간 내 재시작</p>
          <p className={`text-2xl font-semibold mt-1 tabular-nums ${restarting ? 'text-amber-400' : 'text-slate-100'}`}>{restarting}</p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[520px]">
            <thead>
              <tr className="bg-slate-800/50">
                {cols.map(c => (
                  <th key={c.key} onClick={() => handleSort(c.key)}
                    className={`text-left px-3 py-3 text-slate-400 font-medium text-xs uppercase tracking-wider cursor-pointer hover:text-slate-200 select-none ${c.cls || ''}`}>
                    <span className="inline-flex items-center gap-1">{c.label} <SortIcon col={c.key} sortKey={sortKey} sortDir={sortDir} /></span>
                  </th>
                ))}
                <th className="text-left px-3 py-3 text-slate-400 font-medium text-xs uppercase tracking-wider">알림</th>
                <th className="text-right px-3 py-3 text-slate-400 font-medium text-xs uppercase tracking-wider">로그</th>
              </tr>
            </thead>
            <tbody>
              {sorted.length === 0 ? (
                <tr><td colSpan={9} className="text-center py-10 text-slate-600">{!connected ? '연결 중...' : '감시 중인 프로세스가 없습니다.'}</td></tr>
              ) : sorted.map(p => (
                <tr key={p.name} className="border-t border-slate-800 hover:bg-slate-800/40 transition-colors">
                  <td className="px-3 py-3 text-slate-100 font-medium">{p.name}</td>
                  <td className="px-3 py-3"><StateBadge p={p} /></td>
                  <td className="px-3 py-3">
                    {editing === p.name ? (
                      <ThresholdEditor p={p} onSave={saveThreshold} onCancel={() => setEditing(null)} />
                    ) : (
                      <button onClick={() => setEditing(p.name)}
                        title={`${p.window_minutes}분 안에 ${p.restart_threshold}회 이상이면 알림 (클릭해서 변경)`}
                        className={`font-mono text-xs tabular-nums px-1.5 py-0.5 rounded hover:bg-slate-700/60 transition-colors ${
                          (p.restarts_in_window ?? 0) >= p.restart_threshold ? 'text-orange-400' :
                          (p.restarts_in_window ?? 0) > 0 ? 'text-amber-400' : 'text-slate-400'
                        }`}>
                        {p.restarts_in_window ?? '–'}<span className="text-slate-600">/{p.restart_threshold} · {p.window_minutes}분</span>
                      </button>
                    )}
                  </td>
                  <td className={`px-3 py-3 font-mono text-xs tabular-nums ${(p.restarts_24h ?? 0) > 0 ? 'text-amber-400' : 'text-slate-500'}`}>
                    {p.restarts_24h ?? '–'}
                  </td>
                  <td className="px-3 py-3 text-slate-500 font-mono text-xs tabular-nums hidden md:table-cell">{p.restart_time}</td>
                  <td className="px-3 py-3 text-slate-400 text-xs hidden lg:table-cell">{fmtDuration(p.uptime_ms)}</td>
                  <td className="px-3 py-3 text-slate-400 font-mono text-xs tabular-nums hidden sm:table-cell">{fmtMem(p.memory)}</td>
                  <td className="px-3 py-3">
                    <button onClick={() => toggleAlert(p)}
                      title={p.alerts_enabled ? `알림 → ${p.notify_email || '전역 알림 이메일'}` : '알림 꺼짐'}
                      className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs transition-colors ${
                        p.alerts_enabled ? 'bg-indigo-400/10 text-indigo-300 hover:bg-indigo-400/20' : 'bg-slate-800 text-slate-500 hover:text-slate-300'
                      }`}>
                      {p.alerts_enabled ? <><Bell size={12} /> 켬</> : <><BellOff size={12} /> 끔</>}
                    </button>
                  </td>
                  <td className="px-3 py-3 text-right">
                    <button onClick={() => openLog(p.name)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-orange-400 hover:bg-orange-400/10 transition-colors" title="에러 로그 보기">
                      <FileWarning size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {logFor && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50" onClick={() => setLogFor(null)}>
          <div className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-3xl max-h-[80vh] flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
              <p className="text-slate-200 text-sm font-medium">{logFor} — 에러 로그</p>
              <div className="flex items-center gap-1">
                <button onClick={() => openLog(logFor)} className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-400 hover:bg-indigo-400/10 transition-colors" title="새로고침">
                  <RefreshCw size={14} className={logLoading ? 'animate-spin' : ''} />
                </button>
                <button onClick={() => setLogFor(null)} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors">
                  <X size={16} />
                </button>
              </div>
            </div>
            <pre className="overflow-auto p-4 text-xs text-slate-300 font-mono whitespace-pre-wrap break-all leading-relaxed">
              {logLoading ? '불러오는 중...' : logText}
            </pre>
          </div>
        </div>
      )}
    </div>
  )
}

function ThresholdEditor({ p, onSave, onCancel }: {
  p: Pm2Process
  onSave: (name: string, threshold: number, window: number) => void
  onCancel: () => void
}) {
  const [t, setT] = useState(p.restart_threshold)
  const [w, setW] = useState(p.window_minutes)
  return (
    <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
      <input type="number" min={1} value={t} onChange={e => setT(parseInt(e.target.value) || 1)}
        className="w-12 bg-slate-800 border border-slate-700 rounded px-1.5 py-1 text-slate-100 text-xs outline-none focus:border-indigo-500" />
      <span className="text-slate-600 text-xs">회 /</span>
      <input type="number" min={1} value={w} onChange={e => setW(parseInt(e.target.value) || 1)}
        className="w-12 bg-slate-800 border border-slate-700 rounded px-1.5 py-1 text-slate-100 text-xs outline-none focus:border-indigo-500" />
      <span className="text-slate-600 text-xs">분</span>
      <button onClick={() => onSave(p.name, t, w)} className="text-indigo-400 hover:text-indigo-300 text-xs px-1">저장</button>
      <button onClick={onCancel} className="text-slate-500 hover:text-slate-300 text-xs px-1">취소</button>
    </div>
  )
}
