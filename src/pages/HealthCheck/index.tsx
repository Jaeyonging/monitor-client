import { useState, useMemo } from 'react'
import { Plus, Trash2, RefreshCw, CheckCircle, XCircle, Clock, Wifi, WifiOff, ChevronUp, ChevronDown, ChevronsUpDown, Bell, BellOff } from 'lucide-react'
import { addHealthEndpoint, deleteHealthEndpoint, triggerCheck, updateHealthAlert } from '../../api'
import { useSSE } from '../../hooks/useSSE'
import type { HealthEndpoint } from '../../types'

type SortKey = 'name' | 'url' | 'method' | 'is_healthy' | 'last_response_time' | 'last_checked' | 'alerts_enabled'
type SortDir = 'asc' | 'desc'

function downtimeText(since: string | null) {
  if (!since) return null
  const m = Math.max(1, Math.round((Date.now() - new Date(since).getTime()) / 60000))
  if (m < 60) return `${m}분째`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}시간째`
  return `${Math.floor(h / 24)}일째`
}

function StatusBadge({ ep }: { ep: HealthEndpoint }) {
  if (ep.is_healthy === null || ep.last_checked === null) {
    return <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs bg-slate-700 text-slate-400"><Clock size={11} />미체크</span>
  }
  if (ep.is_healthy) {
    return <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs bg-emerald-400/10 text-emerald-400"><CheckCircle size={11} />정상</span>
  }
  // 임계치에 아직 도달하지 않아 메일이 나가지 않은 구간은 '불안정'으로 구분
  const confirmed = ep.alert_state === 'down'
  const dt = downtimeText(ep.down_since)
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs ${
      confirmed ? 'bg-red-400/10 text-red-400' : 'bg-amber-400/10 text-amber-400'
    }`} title={ep.last_error || ''}>
      <XCircle size={11} />
      {confirmed ? '다운' : `불안정 ${ep.consecutive_failures}/${ep.fail_threshold}`}
      {confirmed && dt && <span className="opacity-70">· {dt}</span>}
    </span>
  )
}

function SortIcon({ col, sortKey, sortDir }: { col: SortKey; sortKey: SortKey; sortDir: SortDir }) {
  if (col !== sortKey) return <ChevronsUpDown size={12} className="text-slate-600" />
  return sortDir === 'asc'
    ? <ChevronUp size={12} className="text-indigo-400" />
    : <ChevronDown size={12} className="text-indigo-400" />
}

const defaultForm = { name: '', url: '', method: 'GET', expected_status: 200, interval_minutes: 5, fail_threshold: 2, notify_email: '' }

export default function HealthCheck() {
  const [endpoints, setEndpoints] = useState<HealthEndpoint[]>([])
  const [form, setForm] = useState(defaultForm)
  const [showForm, setShowForm] = useState(false)
  const [checking, setChecking] = useState<number | null>(null)
  const [sortKey, setSortKey] = useState<SortKey>('name')
  const [sortDir, setSortDir] = useState<SortDir>('asc')

  const connected = useSSE<HealthEndpoint[]>('/api/healthcheck/stream', setEndpoints)

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    } else {
      setSortKey(key)
      setSortDir('asc')
    }
  }

  const sorted = useMemo(() => {
    return [...endpoints].sort((a, b) => {
      const av = a[sortKey] ?? ''
      const bv = b[sortKey] ?? ''
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortDir === 'asc' ? av - bv : bv - av
      }
      return sortDir === 'asc'
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av))
    })
  }, [endpoints, sortKey, sortDir])

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    await addHealthEndpoint(form)
    setForm(defaultForm)
    setShowForm(false)
  }

  async function handleDelete(id: number) {
    if (!confirm('삭제하시겠습니까?')) return
    await deleteHealthEndpoint(id)
    setEndpoints(prev => prev.filter(ep => ep.id !== id))
  }

  async function handleToggleAlert(ep: HealthEndpoint) {
    const next = ep.alerts_enabled ? 0 : 1
    setEndpoints(prev => prev.map(e => e.id === ep.id ? { ...e, alerts_enabled: next } : e))
    await updateHealthAlert(ep.id, { alerts_enabled: next })
  }

  async function handleCheck(id: number) {
    setChecking(id)
    try {
      await triggerCheck(id)
    } finally {
      setChecking(null)
    }
  }

  const cols: { key: SortKey; label: string }[] = [
    { key: 'name', label: '이름' },
    { key: 'url', label: 'URL' },
    { key: 'method', label: '메서드' },
    { key: 'is_healthy', label: '상태' },
    { key: 'last_response_time', label: '응답시간' },
    { key: 'last_checked', label: '마지막 체크' },
  ]

  return (
    <div className="p-4 lg:p-6">
      <div className="flex items-start justify-between gap-3 mb-6">
        <div>
          <h1 className="text-xl font-semibold text-slate-100">헬스체크</h1>
          <p className="text-slate-500 text-sm mt-1">HTTP 엔드포인트 상태 모니터링</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className={`flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full ${
            connected ? 'bg-emerald-400/10 text-emerald-400' : 'bg-slate-700 text-slate-400'
          }`}>
            {connected ? <><Wifi size={12} /> 실시간</> : <><WifiOff size={12} /> 연결 중...</>}
          </div>
                      <button
              onClick={() => setShowForm(!showForm)}
              className="flex items-center gap-2 px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-medium transition-colors"
            >
              <Plus size={15} />
              추가
            </button>
          
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleAdd} className="bg-slate-900 border border-slate-800 rounded-xl p-4 mb-5">
          <p className="text-slate-300 text-sm font-medium mb-3">새 엔드포인트</p>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-slate-400 text-xs">이름</label>
              <input type="text" required value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 text-sm outline-none focus:border-indigo-500 transition-colors" />
            </div>
            <div className="flex flex-col gap-1.5 col-span-2">
              <label className="text-slate-400 text-xs">URL</label>
              <input type="url" required value={form.url} onChange={e => setForm(p => ({ ...p, url: e.target.value }))}
                className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 text-sm outline-none focus:border-indigo-500 transition-colors" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-slate-400 text-xs">메서드</label>
              <select value={form.method} onChange={e => setForm(p => ({ ...p, method: e.target.value }))}
                className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 text-sm outline-none focus:border-indigo-500 transition-colors">
                {['GET', 'POST', 'HEAD'].map(m => <option key={m}>{m}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-slate-400 text-xs">기대 상태코드</label>
              <input type="number" value={form.expected_status} onChange={e => setForm(p => ({ ...p, expected_status: parseInt(e.target.value) }))}
                className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 text-sm outline-none focus:border-indigo-500 transition-colors" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-slate-400 text-xs">체크 간격 (분)</label>
              <input type="number" min={1} value={form.interval_minutes} onChange={e => setForm(p => ({ ...p, interval_minutes: parseInt(e.target.value) }))}
                className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 text-sm outline-none focus:border-indigo-500 transition-colors" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-slate-400 text-xs">알림 임계치 (연속 실패)</label>
              <input type="number" min={1} value={form.fail_threshold} onChange={e => setForm(p => ({ ...p, fail_threshold: parseInt(e.target.value) }))}
                className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 text-sm outline-none focus:border-indigo-500 transition-colors" />
            </div>
            <div className="flex flex-col gap-1.5 col-span-2">
              <label className="text-slate-400 text-xs">알림 이메일 <span className="text-slate-600">(비우면 전역 설정 사용)</span></label>
              <input type="email" value={form.notify_email} onChange={e => setForm(p => ({ ...p, notify_email: e.target.value }))}
                className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 text-sm outline-none focus:border-indigo-500 transition-colors" />
            </div>
          </div>
          <div className="flex gap-2 mt-3">
            <button type="submit" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-medium transition-colors">추가</button>
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 bg-slate-800 border border-slate-700 text-slate-400 hover:text-slate-100 rounded-lg text-sm transition-colors">취소</button>
          </div>
        </form>
      )}

      <div className="rounded-xl border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[420px]">
            <thead>
              <tr className="bg-slate-800/50">
                <th onClick={() => handleSort('name')} className="text-left px-3 py-3 text-slate-400 font-medium text-xs uppercase tracking-wider cursor-pointer hover:text-slate-200 select-none">
                  <span className="inline-flex items-center gap-1">이름 <SortIcon col="name" sortKey={sortKey} sortDir={sortDir} /></span>
                </th>
                <th onClick={() => handleSort('url')} className="text-left px-3 py-3 text-slate-400 font-medium text-xs uppercase tracking-wider cursor-pointer hover:text-slate-200 select-none hidden md:table-cell">
                  <span className="inline-flex items-center gap-1">URL <SortIcon col="url" sortKey={sortKey} sortDir={sortDir} /></span>
                </th>
                <th onClick={() => handleSort('method')} className="text-left px-3 py-3 text-slate-400 font-medium text-xs uppercase tracking-wider cursor-pointer hover:text-slate-200 select-none hidden sm:table-cell">
                  <span className="inline-flex items-center gap-1">메서드 <SortIcon col="method" sortKey={sortKey} sortDir={sortDir} /></span>
                </th>
                <th onClick={() => handleSort('is_healthy')} className="text-left px-3 py-3 text-slate-400 font-medium text-xs uppercase tracking-wider cursor-pointer hover:text-slate-200 select-none">
                  <span className="inline-flex items-center gap-1">상태 <SortIcon col="is_healthy" sortKey={sortKey} sortDir={sortDir} /></span>
                </th>
                <th onClick={() => handleSort('last_response_time')} className="text-left px-3 py-3 text-slate-400 font-medium text-xs uppercase tracking-wider cursor-pointer hover:text-slate-200 select-none hidden sm:table-cell">
                  <span className="inline-flex items-center gap-1">응답 <SortIcon col="last_response_time" sortKey={sortKey} sortDir={sortDir} /></span>
                </th>
                <th onClick={() => handleSort('last_checked')} className="text-left px-3 py-3 text-slate-400 font-medium text-xs uppercase tracking-wider cursor-pointer hover:text-slate-200 select-none hidden lg:table-cell">
                  <span className="inline-flex items-center gap-1">마지막 체크 <SortIcon col="last_checked" sortKey={sortKey} sortDir={sortDir} /></span>
                </th>
                <th onClick={() => handleSort('alerts_enabled')} className="text-left px-3 py-3 text-slate-400 font-medium text-xs uppercase tracking-wider cursor-pointer hover:text-slate-200 select-none">
                  <span className="inline-flex items-center gap-1">알림 <SortIcon col="alerts_enabled" sortKey={sortKey} sortDir={sortDir} /></span>
                </th>
                <th className="text-right px-3 py-3 text-slate-400 font-medium text-xs uppercase tracking-wider">액션</th>
              </tr>
            </thead>
            <tbody>
              {sorted.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-10 text-slate-600">{!connected ? '연결 중...' : '등록된 엔드포인트가 없습니다.'}</td></tr>
              ) : (
                sorted.map(ep => (
                  <tr key={ep.id} className="border-t border-slate-800 hover:bg-slate-800/40 transition-colors">
                    <td className="px-3 py-3 text-slate-100 font-medium">{ep.name}</td>
                    <td className="px-3 py-3 text-slate-400 font-mono text-xs max-w-[160px] truncate hidden md:table-cell">{ep.url}</td>
                    <td className="px-3 py-3 hidden sm:table-cell">
                      <span className="px-2 py-0.5 rounded bg-slate-700 text-slate-300 text-xs font-mono">{ep.method}</span>
                    </td>
                    <td className="px-3 py-3"><StatusBadge ep={ep} /></td>
                    <td className="px-3 py-3 text-slate-400 font-mono text-xs tabular-nums hidden sm:table-cell">
                      {ep.last_response_time != null ? `${ep.last_response_time}ms` : '–'}
                    </td>
                    <td className="px-3 py-3 text-slate-500 text-xs hidden lg:table-cell">
                      {ep.last_checked ? new Date(ep.last_checked).toLocaleString('ko-KR') : '–'}
                    </td>
                    <td className="px-3 py-3">
                      <button
                        onClick={() => handleToggleAlert(ep)}
                        title={ep.alerts_enabled
                          ? `다운/복구 메일 발송 → ${ep.notify_email || '전역 알림 이메일'}`
                          : '알림 꺼짐'}
                        className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs transition-colors ${
                          ep.alerts_enabled
                            ? 'bg-indigo-400/10 text-indigo-300 hover:bg-indigo-400/20'
                            : 'bg-slate-800 text-slate-500 hover:text-slate-300'
                        }`}
                      >
                        {ep.alerts_enabled ? <><Bell size={12} /> 켬</> : <><BellOff size={12} /> 끔</>}
                      </button>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center justify-end gap-1">
                                                  <>
                            <button onClick={() => handleCheck(ep.id)} disabled={checking === ep.id}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-400 hover:bg-indigo-400/10 transition-colors disabled:opacity-50" title="지금 체크">
                              <RefreshCw size={14} className={checking === ep.id ? 'animate-spin' : ''} />
                            </button>
                            <button onClick={() => handleDelete(ep.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-400/10 transition-colors" title="삭제">
                              <Trash2 size={14} />
                            </button>
                          </>
                        
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
