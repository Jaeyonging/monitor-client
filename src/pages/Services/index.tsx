import { useState, useMemo } from 'react'
import { Wifi, WifiOff, ChevronUp, ChevronDown, ChevronsUpDown } from 'lucide-react'
import { useSSE } from '../../hooks/useSSE'
import { useAuthStore } from '../../store/authStore'
import GuestBlock from '../../component/GuestBlock'
import type { ProcessList } from '../../types'

type SortKey = 'pid' | 'name' | 'cpu' | 'mem' | 'memRss' | 'state' | 'command'
type SortDir = 'asc' | 'desc'

function formatMem(bytes: number) {
  const mb = bytes / 1024
  if (mb >= 1024) return `${(mb / 1024).toFixed(1)} GB`
  return `${Math.round(mb)} MB`
}

const stateColor: Record<string, string> = {
  running: 'text-emerald-400 bg-emerald-400/10',
  sleeping: 'text-slate-400 bg-slate-400/10',
  stopped: 'text-red-400 bg-red-400/10',
  zombie: 'text-amber-400 bg-amber-400/10',
}

function SortIcon({ col, sortKey, sortDir }: { col: SortKey; sortKey: SortKey; sortDir: SortDir }) {
  if (col !== sortKey) return <ChevronsUpDown size={12} className="text-slate-600" />
  return sortDir === 'asc'
    ? <ChevronUp size={12} className="text-indigo-400" />
    : <ChevronDown size={12} className="text-indigo-400" />
}

export default function Services() {
  const isGuest = useAuthStore(s => s.isGuest)
  const [data, setData] = useState<ProcessList | null>(null)
  const [search, setSearch] = useState('')
  const [sortKey, setSortKey] = useState<SortKey>('cpu')
  const [sortDir, setSortDir] = useState<SortDir>('desc')

  const connected = useSSE<ProcessList>('/api/services/stream', setData)

  const sorted = useMemo(() => {
    const list = data?.list.filter(p =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.command.toLowerCase().includes(search.toLowerCase())
    ) ?? []

    return [...list].sort((a, b) => {
      const av = a[sortKey]
      const bv = b[sortKey]
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortDir === 'asc' ? av - bv : bv - av
      }
      return sortDir === 'asc'
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av))
    })
  }, [data, search, sortKey, sortDir])

  if (isGuest) return <GuestBlock message="프로세스 목록은 관리자만 볼 수 있습니다." />

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    } else {
      setSortKey(key)
      setSortDir('desc')
    }
  }

  const cols: { key: SortKey; label: string }[] = [
    { key: 'pid', label: 'PID' },
    { key: 'name', label: '이름' },
    { key: 'cpu', label: 'CPU' },
    { key: 'mem', label: '메모리' },
    { key: 'memRss', label: 'RSS' },
    { key: 'state', label: '상태' },
    { key: 'command', label: '명령어' },
  ]

  return (
    <div className="p-4 lg:p-6">
      <div className="flex items-start justify-between gap-3 mb-6">
        <div>
          <h1 className="text-xl font-semibold text-slate-100">프로세스</h1>
          {data && (
            <p className="text-slate-500 text-sm mt-1">
              전체 {data.total} · 실행 중 {data.running} · 슬립 {data.sleeping}
            </p>
          )}
        </div>
        <div className={`flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full shrink-0 ${
          connected ? 'bg-emerald-400/10 text-emerald-400' : 'bg-slate-700 text-slate-400'
        }`}>
          {connected ? <><Wifi size={12} /> 실시간</> : <><WifiOff size={12} /> 연결 중...</>}
        </div>
      </div>

      <div className="mb-4">
        <input
          type="text"
          placeholder="프로세스 이름 검색..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-500 text-sm outline-none focus:border-indigo-500 transition-colors w-full sm:w-64"
        />
      </div>

      <div className="rounded-xl border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[500px]">
            <thead>
              <tr className="bg-slate-800/50">
                <th onClick={() => handleSort('pid')} className="text-left px-3 py-3 text-slate-400 font-medium text-xs uppercase tracking-wider cursor-pointer hover:text-slate-200 select-none hidden sm:table-cell">
                  <span className="inline-flex items-center gap-1">PID <SortIcon col="pid" sortKey={sortKey} sortDir={sortDir} /></span>
                </th>
                <th onClick={() => handleSort('name')} className="text-left px-3 py-3 text-slate-400 font-medium text-xs uppercase tracking-wider cursor-pointer hover:text-slate-200 select-none">
                  <span className="inline-flex items-center gap-1">이름 <SortIcon col="name" sortKey={sortKey} sortDir={sortDir} /></span>
                </th>
                <th onClick={() => handleSort('cpu')} className="text-left px-3 py-3 text-slate-400 font-medium text-xs uppercase tracking-wider cursor-pointer hover:text-slate-200 select-none">
                  <span className="inline-flex items-center gap-1">CPU <SortIcon col="cpu" sortKey={sortKey} sortDir={sortDir} /></span>
                </th>
                <th onClick={() => handleSort('mem')} className="text-left px-3 py-3 text-slate-400 font-medium text-xs uppercase tracking-wider cursor-pointer hover:text-slate-200 select-none">
                  <span className="inline-flex items-center gap-1">메모리 <SortIcon col="mem" sortKey={sortKey} sortDir={sortDir} /></span>
                </th>
                <th onClick={() => handleSort('memRss')} className="text-left px-3 py-3 text-slate-400 font-medium text-xs uppercase tracking-wider cursor-pointer hover:text-slate-200 select-none hidden md:table-cell">
                  <span className="inline-flex items-center gap-1">RSS <SortIcon col="memRss" sortKey={sortKey} sortDir={sortDir} /></span>
                </th>
                <th onClick={() => handleSort('state')} className="text-left px-3 py-3 text-slate-400 font-medium text-xs uppercase tracking-wider cursor-pointer hover:text-slate-200 select-none">
                  <span className="inline-flex items-center gap-1">상태 <SortIcon col="state" sortKey={sortKey} sortDir={sortDir} /></span>
                </th>
                <th onClick={() => handleSort('command')} className="text-left px-3 py-3 text-slate-400 font-medium text-xs uppercase tracking-wider cursor-pointer hover:text-slate-200 select-none hidden lg:table-cell">
                  <span className="inline-flex items-center gap-1">명령어 <SortIcon col="command" sortKey={sortKey} sortDir={sortDir} /></span>
                </th>
              </tr>
            </thead>
            <tbody>
              {sorted.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-10 text-slate-600">{!connected ? '연결 중...' : '프로세스가 없습니다.'}</td></tr>
              ) : (
                sorted.map(p => (
                  <tr key={p.pid} className="border-t border-slate-800 hover:bg-slate-800/40 transition-colors">
                    <td className="px-3 py-2.5 text-slate-500 font-mono text-xs hidden sm:table-cell">{p.pid}</td>
                    <td className="px-3 py-2.5 text-slate-100 font-medium text-sm">{p.name}</td>
                    <td className="px-3 py-2.5">
                      <span className={`font-mono text-sm tabular-nums ${p.cpu > 50 ? 'text-red-400' : p.cpu > 20 ? 'text-amber-400' : 'text-slate-300'}`}>
                        {p.cpu.toFixed(1)}%
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-slate-300 font-mono text-sm tabular-nums">{p.mem.toFixed(1)}%</td>
                    <td className="px-3 py-2.5 text-slate-400 font-mono text-sm tabular-nums hidden md:table-cell">{formatMem(p.memRss)}</td>
                    <td className="px-3 py-2.5">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${stateColor[p.state?.toLowerCase()] ?? 'text-slate-400 bg-slate-400/10'}`}>
                        {p.state}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-slate-500 font-mono text-xs max-w-[200px] truncate hidden lg:table-cell">{p.command}</td>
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
