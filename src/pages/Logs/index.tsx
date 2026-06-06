import { useState, useCallback, useRef, useEffect } from 'react'
import { RefreshCw, Search } from 'lucide-react'
import { getLogFiles, getLogContent } from '../../api'
import { useAuthStore } from '../../store/authStore'
import GuestBlock from '../../component/GuestBlock'
import type { LogFile } from '../../types'

function formatSize(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  return `${Math.round(bytes / 1024)} KB`
}

export default function Logs() {
  const isGuest = useAuthStore(s => s.isGuest)
  const [files, setFiles] = useState<LogFile[]>([])
  const [selected, setSelected] = useState<string>('')
  const [lines, setLines] = useState<string[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)
  const [autoScroll, setAutoScroll] = useState(true)
  const bottomRef = useRef<HTMLDivElement>(null)

  const fetchFiles = useCallback(async () => {
    const res = await getLogFiles()
    setFiles(res.data)
  }, [])

  const fetchContent = useCallback(async (path: string) => {
    if (!path) return
    setLoading(true)
    try {
      const res = await getLogContent(path, 300)
      setLines(res.data.lines)
    } catch (err: any) {
      setLines([`오류: ${err.response?.data?.error || err.message}`])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchFiles() }, [fetchFiles])
  useEffect(() => { if (selected) fetchContent(selected) }, [selected, fetchContent])

  useEffect(() => {
    if (autoScroll) bottomRef.current?.scrollIntoView()
  }, [lines, autoScroll])

  const filtered = search
    ? lines.filter(l => l.toLowerCase().includes(search.toLowerCase()))
    : lines

  function highlightSearch(line: string) {
    if (!search) return line
    const idx = line.toLowerCase().indexOf(search.toLowerCase())
    if (idx === -1) return line
    return (
      <>
        {line.slice(0, idx)}
        <mark className="bg-indigo-400/30 text-indigo-300 rounded-sm">{line.slice(idx, idx + search.length)}</mark>
        {line.slice(idx + search.length)}
      </>
    )
  }

  if (isGuest) return <GuestBlock message="로그 파일은 서버 내부 정보를 포함합니다." />

  return (
    <div className="p-4 lg:p-6 flex flex-col h-screen">
      <div className="mb-5">
        <h1 className="text-xl font-semibold text-slate-100">로그 뷰어</h1>
        <p className="text-slate-500 text-sm mt-1">/var/log 내 로그 파일</p>
      </div>

      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <select
          value={selected}
          onChange={e => setSelected(e.target.value)}
          className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 text-sm outline-none focus:border-indigo-500 transition-colors max-w-xs"
        >
          <option value="">파일 선택...</option>
          {files.map(f => (
            <option key={f.path} value={f.path}>
              {f.path.replace('/var/log/', '')} ({formatSize(f.size)})
            </option>
          ))}
        </select>

        <div className="flex items-center gap-2 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2">
          <Search size={14} className="text-slate-500" />
          <input
            type="text"
            placeholder="검색..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="bg-transparent text-slate-100 text-sm outline-none placeholder-slate-500 w-40"
          />
        </div>

        <button
          onClick={() => fetchContent(selected)}
          disabled={!selected || loading}
          className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-700 text-sm transition-colors disabled:opacity-40"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          새로고침
        </button>

        <label className="flex items-center gap-2 text-slate-400 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={autoScroll}
            onChange={e => setAutoScroll(e.target.checked)}
            className="accent-indigo-500"
          />
          자동 스크롤
        </label>

        {search && (
          <span className="text-slate-500 text-xs">{filtered.length}개 일치</span>
        )}
      </div>

      <div className="flex-1 bg-slate-950 border border-slate-800 rounded-xl overflow-auto log-viewer p-4">
        {!selected ? (
          <p className="text-slate-600 text-center py-10">파일을 선택해주세요.</p>
        ) : loading ? (
          <p className="text-slate-600 text-center py-10">로딩 중...</p>
        ) : filtered.length === 0 ? (
          <p className="text-slate-600 text-center py-10">내용이 없습니다.</p>
        ) : (
          <>
            {filtered.map((line, i) => (
              <div
                key={i}
                className={`py-px text-slate-400 leading-relaxed ${
                  search && line.toLowerCase().includes(search.toLowerCase())
                    ? 'bg-indigo-400/5'
                    : ''
                }`}
              >
                <span className="text-slate-600 mr-3 select-none text-xs">{i + 1}</span>
                {highlightSearch(line)}
              </div>
            ))}
            <div ref={bottomRef} />
          </>
        )}
      </div>
    </div>
  )
}
