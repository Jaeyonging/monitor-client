import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import {
  Folder, File, FileText, FileCode2, Image, Archive,
  ChevronRight, Home, ChevronUp, ChevronDown, ChevronsUpDown,
  Eye, EyeOff, ArrowLeft, RefreshCw, X, FilePlus, FolderPlus, Trash2, Copy,
} from 'lucide-react'
import { getFiles, getFileContent, createDir, createFile, requestDeleteFile, confirmDeleteFile } from '../../api'
import { useAuthStore } from '../../store/authStore'
import GuestBlock from '../../component/GuestBlock'
import type { FileItem, DirListing } from '../../types'

type SortKey = 'name' | 'size' | 'mtime' | 'mode'
type SortDir = 'asc' | 'desc'

interface ContextMenu { x: number; y: number; item: FileItem | null }
interface CreateDialog { type: 'file' | 'dir'; name: string }
interface DeleteOtp { item: FileItem; email: string; code: string; loading: boolean; error: string }

function formatSize(bytes: number) {
  if (bytes === 0) return '–'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`
}

function FileIcon({ item, size = 15 }: { item: FileItem; size?: number }) {
  if (item.type === 'dir') return <Folder size={size} className="text-amber-400 shrink-0" />
  const ext = item.name.split('.').pop()?.toLowerCase() || ''
  if (['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp', 'ico'].includes(ext))
    return <Image size={size} className="text-blue-400 shrink-0" />
  if (['js', 'ts', 'tsx', 'jsx', 'py', 'sh', 'go', 'rs', 'c', 'cpp', 'java', 'php', 'rb'].includes(ext))
    return <FileCode2 size={size} className="text-indigo-400 shrink-0" />
  if (['json', 'yaml', 'yml', 'toml', 'env', 'conf', 'config', 'ini'].includes(ext))
    return <FileText size={size} className="text-emerald-400 shrink-0" />
  if (['gz', 'zip', 'tar', 'bz2', 'xz', 'rar', '7z'].includes(ext))
    return <Archive size={size} className="text-orange-400 shrink-0" />
  if (['log', 'txt', 'md'].includes(ext))
    return <FileText size={size} className="text-slate-400 shrink-0" />
  return <File size={size} className="text-slate-500 shrink-0" />
}

function SortIcon({ col, sortKey, sortDir }: { col: SortKey; sortKey: SortKey; sortDir: SortDir }) {
  if (col !== sortKey) return <ChevronsUpDown size={12} className="text-slate-600" />
  return sortDir === 'asc'
    ? <ChevronUp size={12} className="text-indigo-400" />
    : <ChevronDown size={12} className="text-indigo-400" />
}

export default function Files() {
  const isGuest = useAuthStore(s => s.isGuest)
  const [listing, setListing] = useState<DirListing | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showHidden, setShowHidden] = useState(false)
  const [search, setSearch] = useState('')
  const [sortKey, setSortKey] = useState<SortKey>('name')
  const [sortDir, setSortDir] = useState<SortDir>('asc')

  // 파일 뷰어
  const [viewerFile, setViewerFile] = useState<FileItem | null>(null)
  const [viewerContent, setViewerContent] = useState<string | null>(null)
  const [viewerLoading, setViewerLoading] = useState(false)
  const [viewerError, setViewerError] = useState<string | null>(null)

  // 우클릭 메뉴
  const [ctxMenu, setCtxMenu] = useState<ContextMenu | null>(null)
  const ctxRef = useRef<HTMLDivElement>(null)

  // 생성 다이얼로그
  const [createDialog, setCreateDialog] = useState<CreateDialog | null>(null)
  const createInputRef = useRef<HTMLInputElement>(null)

  // OTP 삭제 다이얼로그
  const [deleteOtp, setDeleteOtp] = useState<DeleteOtp | null>(null)

  // 클릭 외부 시 컨텍스트 메뉴 닫기
  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (ctxRef.current && !ctxRef.current.contains(e.target as Node)) {
        setCtxMenu(null)
      }
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [])

  // 생성 다이얼로그 열리면 input 포커스
  useEffect(() => {
    if (createDialog) setTimeout(() => createInputRef.current?.focus(), 50)
  }, [createDialog])

  const loadPath = useCallback(async (path?: string) => {
    setLoading(true)
    setError(null)
    try {
      const res = await getFiles(path)
      setListing(res.data)
      setSearch('')
    } catch (err: any) {
      setError(err.response?.data?.error || '디렉토리를 불러올 수 없습니다.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadPath() }, [loadPath])

  async function openFile(item: FileItem) {
    setViewerFile(item)
    setViewerContent(null)
    setViewerError(null)
    setViewerLoading(true)
    try {
      const res = await getFileContent(item.path)
      setViewerContent(res.data.content)
    } catch (err: any) {
      setViewerError(err.response?.data?.error || '파일을 읽을 수 없습니다.')
    } finally {
      setViewerLoading(false)
    }
  }

  function handleRowClick(item: FileItem) {
    if (item.type === 'dir') loadPath(item.path)
    else openFile(item)
  }

  function handleContextMenu(e: React.MouseEvent, item: FileItem | null) {
    e.preventDefault()
    setCtxMenu({ x: e.clientX, y: e.clientY, item })
  }

  async function handleCreate() {
    if (!createDialog || !createDialog.name.trim() || !listing) return
    const fullPath = `${listing.path}/${createDialog.name.trim()}`
    try {
      if (createDialog.type === 'dir') await createDir(fullPath)
      else await createFile(fullPath)
      setCreateDialog(null)
      loadPath(listing.path)
    } catch (err: any) {
      alert(err.response?.data?.error || '생성 오류')
    }
  }

  async function handleDelete(item: FileItem) {
    if (!confirm(`"${item.name}"을(를) 삭제하시겠습니까?\n이메일로 인증 코드가 전송됩니다.`)) return
    try {
      const res = await requestDeleteFile(item.path)
      setDeleteOtp({ item, email: res.data.email, code: '', loading: false, error: '' })
    } catch (err: any) {
      alert(err.response?.data?.error || '인증 요청 오류')
    }
  }

  async function confirmDelete() {
    if (!deleteOtp) return
    setDeleteOtp(d => d ? { ...d, loading: true, error: '' } : null)
    try {
      await confirmDeleteFile(deleteOtp.item.path, deleteOtp.code)
      setDeleteOtp(null)
      loadPath(listing?.path)
    } catch (err: any) {
      setDeleteOtp(d => d ? { ...d, loading: false, error: err.response?.data?.error || '삭제 오류' } : null)
    }
  }

  function handleSort(key: SortKey) {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortKey(key); setSortDir('asc') }
  }

  const sorted = useMemo(() => {
    if (!listing) return []
    let items = listing.items
    if (!showHidden) items = items.filter(i => !i.name.startsWith('.'))
    if (search) items = items.filter(i => i.name.toLowerCase().includes(search.toLowerCase()))
    return [...items].sort((a, b) => {
      if (a.type !== b.type) return a.type === 'dir' ? -1 : 1
      if (sortKey === 'size') return sortDir === 'asc' ? a.size - b.size : b.size - a.size
      const av = (sortKey === 'mtime' ? a.mtime : a[sortKey]) || ''
      const bv = (sortKey === 'mtime' ? b.mtime : b[sortKey]) || ''
      return sortDir === 'asc' ? String(av).localeCompare(String(bv)) : String(bv).localeCompare(String(av))
    })
  }, [listing, showHidden, search, sortKey, sortDir])

  const breadcrumbs = useMemo(() => {
    if (!listing) return []
    const root = listing.root
    const parts = listing.path.replace(root, '').split('/').filter(Boolean)
    const crumbs = [{ label: '~', path: root }]
    let acc = root
    for (const p of parts) { acc = `${acc}/${p}`; crumbs.push({ label: p, path: acc }) }
    return crumbs
  }, [listing])

  const cols: { key: SortKey; label: string }[] = [
    { key: 'name', label: '이름' },
    { key: 'size', label: '크기' },
    { key: 'mtime', label: '수정일' },
    { key: 'mode', label: '권한' },
  ]

  const lineCount = viewerContent?.split('\n').length ?? 0

  if (isGuest) return <GuestBlock message="파일 시스템 접근은 관리자만 가능합니다." />

  return (
    <div className="p-4 lg:p-6" onContextMenu={e => handleContextMenu(e, null)}>
      <div className="flex items-center justify-between gap-3 mb-4">
        <h1 className="text-xl font-semibold text-slate-100">파일 탐색기</h1>
        <button onClick={() => loadPath(listing?.path)} className="p-2 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded-lg transition-colors" title="새로고침">
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Breadcrumb */}
      {breadcrumbs.length > 0 && (
        <div className="flex items-center gap-1 mb-4 bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 flex-wrap">
          {breadcrumbs.map((crumb, i) => (
            <span key={crumb.path} className="flex items-center gap-1">
              {i > 0 && <ChevronRight size={12} className="text-slate-700" />}
              {i === 0 && <Home size={12} className="text-slate-500 mr-0.5" />}
              <button onClick={() => loadPath(crumb.path)} className={`text-sm transition-colors hover:text-indigo-400 ${i === breadcrumbs.length - 1 ? 'text-slate-200 font-medium' : 'text-slate-500'}`}>
                {crumb.label}
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Toolbar */}
      <div className="flex items-center gap-2 mb-4 flex-wrap">
        <input type="text" placeholder="파일 검색..." value={search} onChange={e => setSearch(e.target.value)}
          className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-500 text-sm outline-none focus:border-indigo-500 transition-colors w-52" />
        <button onClick={() => setShowHidden(v => !v)}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors border ${showHidden ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-400' : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-slate-100'}`}>
          {showHidden ? <Eye size={13} /> : <EyeOff size={13} />} 숨김 파일
        </button>
        {listing && listing.path !== listing.root && (
          <button onClick={() => loadPath(listing.path.split('/').slice(0, -1).join('/') || listing.root)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-800 border border-slate-700 text-slate-400 hover:text-slate-100 transition-colors">
            <ArrowLeft size={13} /> 상위 폴더
          </button>
        )}
        <div className="ml-auto flex items-center gap-1.5">
          <button onClick={() => setCreateDialog({ type: 'file', name: '' })}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-800 border border-slate-700 text-slate-400 hover:text-slate-100 transition-colors">
            <FilePlus size={13} /> 새 파일
          </button>
          <button onClick={() => setCreateDialog({ type: 'dir', name: '' })}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-800 border border-slate-700 text-slate-400 hover:text-slate-100 transition-colors">
            <FolderPlus size={13} /> 새 폴더
          </button>
        </div>
      </div>

      {error && <div className="bg-red-400/10 border border-red-400/20 rounded-xl px-4 py-3 text-red-400 text-sm mb-4">{error}</div>}

      {/* 파일 목록 */}
      <div className="rounded-xl border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
        <table className="w-full text-sm min-w-[480px]">
          <thead>
            <tr className="bg-slate-800/50">
              {cols.map(({ key, label }) => (
                <th key={key} onClick={() => handleSort(key)}
                  className={`text-left px-4 py-3 text-slate-400 font-medium text-xs uppercase tracking-wider cursor-pointer hover:text-slate-200 select-none ${key !== 'name' ? 'hidden sm:table-cell' : ''}`}>
                  <span className="inline-flex items-center gap-1.5">{label}<SortIcon col={key} sortKey={sortKey} sortDir={sortDir} /></span>
                </th>
              ))}
              <th className="px-3 py-3 hidden sm:table-cell w-10"></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} className="text-center py-12 text-slate-600">불러오는 중...</td></tr>
            ) : sorted.length === 0 ? (
              <tr><td colSpan={5} className="text-center py-12 text-slate-600">{search ? '검색 결과가 없습니다.' : '파일이 없습니다.'}</td></tr>
            ) : sorted.map(item => (
              <tr key={item.path}
                onClick={() => handleRowClick(item)}
                onContextMenu={e => { e.stopPropagation(); handleContextMenu(e, item) }}
                className={`border-t border-slate-800 transition-colors cursor-pointer ${item.type === 'dir' ? 'hover:bg-amber-400/5' : 'hover:bg-slate-800/40'}`}>
                <td className="px-4 py-2.5">
                  <span className="flex items-center gap-2.5">
                    <FileIcon item={item} />
                    <span className={item.type === 'dir' ? 'text-slate-100 font-medium' : 'text-slate-300'}>{item.name}</span>
                    {item.type === 'dir' && <ChevronRight size={13} className="text-slate-700 ml-auto" />}
                  </span>
                </td>
                <td className="px-4 py-2.5 text-slate-500 font-mono text-xs tabular-nums hidden sm:table-cell">
                  {item.type === 'dir' ? '–' : formatSize(item.size)}
                </td>
                <td className="px-4 py-2.5 text-slate-500 text-xs hidden sm:table-cell">
                  {item.mtime ? new Date(item.mtime).toLocaleString('ko-KR') : '–'}
                </td>
                <td className="px-4 py-2.5 font-mono text-xs text-slate-600 hidden sm:table-cell">{item.mode}</td>
                <td className="px-3 py-2.5 hidden sm:table-cell">
                  <button onClick={e => { e.stopPropagation(); handleDelete(item) }}
                    className="p-1 rounded text-slate-700 hover:text-red-400 hover:bg-red-400/10 transition-colors opacity-0 group-hover:opacity-100"
                    title="삭제">
                    <Trash2 size={13} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>

      {listing && !loading && (
        <p className="text-slate-700 text-xs mt-2 text-right">{sorted.length}개 항목 · 우클릭으로 새 파일/폴더 생성</p>
      )}

      {/* 우클릭 컨텍스트 메뉴 */}
      {ctxMenu && (
        <div ref={ctxRef}
          className="fixed z-50 bg-slate-800 border border-slate-700 rounded-xl shadow-2xl py-1 min-w-[170px]"
          style={{ top: ctxMenu.y, left: ctxMenu.x }}>
          <button onClick={() => { setCtxMenu(null); setCreateDialog({ type: 'file', name: '' }) }}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-slate-300 hover:bg-slate-700 hover:text-slate-100 transition-colors text-left">
            <FilePlus size={14} className="text-indigo-400" /> 새 파일
          </button>
          <button onClick={() => { setCtxMenu(null); setCreateDialog({ type: 'dir', name: '' }) }}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-slate-300 hover:bg-slate-700 hover:text-slate-100 transition-colors text-left">
            <FolderPlus size={14} className="text-amber-400" /> 새 폴더
          </button>
          {ctxMenu.item && (
            <>
              <div className="my-1 border-t border-slate-700" />
              {ctxMenu.item.type === 'file' && (
                <button onClick={() => { setCtxMenu(null); openFile(ctxMenu.item!) }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-slate-300 hover:bg-slate-700 hover:text-slate-100 transition-colors text-left">
                  <Eye size={14} className="text-slate-400" /> 내용 보기
                </button>
              )}
              <button onClick={() => { navigator.clipboard.writeText(ctxMenu.item!.path); setCtxMenu(null) }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-slate-300 hover:bg-slate-700 hover:text-slate-100 transition-colors text-left">
                <Copy size={14} className="text-slate-400" /> 경로 복사
              </button>
              <button onClick={() => { setCtxMenu(null); handleDelete(ctxMenu.item!) }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-red-400 hover:bg-red-400/10 transition-colors text-left">
                <Trash2 size={14} /> 삭제
              </button>
            </>
          )}
        </div>
      )}

      {/* 생성 다이얼로그 */}
      {createDialog && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 w-full max-w-sm shadow-2xl">
            <h3 className="text-slate-100 font-medium mb-1">
              {createDialog.type === 'dir' ? '새 폴더' : '새 파일'}
            </h3>
            <p className="text-slate-500 text-xs mb-4">{listing?.path}</p>
            <input ref={createInputRef} type="text" placeholder={createDialog.type === 'dir' ? '폴더 이름' : '파일 이름'}
              value={createDialog.name} onChange={e => setCreateDialog(d => d ? { ...d, name: e.target.value } : d)}
              onKeyDown={e => { if (e.key === 'Enter') handleCreate(); if (e.key === 'Escape') setCreateDialog(null) }}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2.5 text-slate-100 text-sm outline-none focus:border-indigo-500 transition-colors mb-4" />
            <div className="flex gap-2">
              <button onClick={handleCreate}
                className="flex-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-medium transition-colors">
                만들기
              </button>
              <button onClick={() => setCreateDialog(null)}
                className="flex-1 px-4 py-2 bg-slate-800 border border-slate-700 text-slate-400 hover:text-slate-100 rounded-lg text-sm transition-colors">
                취소
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 파일 뷰어 드로어 */}
      {viewerFile && (
        <div className="fixed inset-0 z-50 flex">
          <div className="flex-1 bg-black/40" onClick={() => setViewerFile(null)} />
          <div className="w-full sm:w-[640px] lg:w-[720px] bg-slate-950 border-l border-slate-800 flex flex-col h-full overflow-hidden">
            {/* 헤더 */}
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-800 shrink-0">
              <FileIcon item={viewerFile} size={16} />
              <div className="flex-1 min-w-0">
                <p className="text-slate-100 font-medium text-sm truncate">{viewerFile.name}</p>
                <p className="text-slate-600 text-xs font-mono truncate">{viewerFile.path}</p>
              </div>
              <button onClick={() => setViewerFile(null)} className="p-1.5 text-slate-500 hover:text-slate-100 hover:bg-slate-800 rounded-lg transition-colors shrink-0">
                <X size={16} />
              </button>
            </div>

            {/* 내용 */}
            <div className="flex-1 overflow-auto">
              {viewerLoading && (
                <div className="flex items-center justify-center h-32 text-slate-600 text-sm">불러오는 중...</div>
              )}
              {viewerError && (
                <div className="m-4 bg-red-400/10 border border-red-400/20 rounded-xl px-4 py-3 text-red-400 text-sm">{viewerError}</div>
              )}
              {viewerContent !== null && (
                <>
                  <div className="flex items-center justify-between px-4 py-2 bg-slate-900 border-b border-slate-800 text-xs text-slate-500">
                    <span>{lineCount.toLocaleString()}줄 · {formatSize(viewerFile.size)}</span>
                    <span>{viewerFile.mtime ? new Date(viewerFile.mtime).toLocaleString('ko-KR') : ''}</span>
                  </div>
                  <div className="flex">
                    {/* 줄 번호 */}
                    <div className="select-none px-3 py-4 text-right text-slate-700 font-mono text-xs leading-5 bg-slate-900/50 border-r border-slate-800 shrink-0 min-w-[3rem]">
                      {viewerContent.split('\n').map((_, i) => (
                        <div key={i}>{i + 1}</div>
                      ))}
                    </div>
                    {/* 코드 내용 */}
                    <pre className="flex-1 px-4 py-4 text-slate-300 font-mono text-xs leading-5 overflow-x-auto whitespace-pre">
                      {viewerContent}
                    </pre>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 삭제 OTP 모달 */}
      {deleteOtp && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-sm">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
              <h3 className="text-slate-200 font-medium text-sm">삭제 인증</h3>
              <button onClick={() => setDeleteOtp(null)} className="text-slate-500 hover:text-slate-100"><X size={16} /></button>
            </div>
            <div className="p-4">
              <p className="text-slate-400 text-sm mb-1">
                <span className="text-slate-200 font-medium">"{deleteOtp.item.name}"</span> 삭제
              </p>
              <p className="text-slate-600 text-xs mb-4">{deleteOtp.email}으로 발송된 6자리 인증 코드를 입력하세요.</p>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={deleteOtp.code}
                onChange={e => setDeleteOtp(d => d ? { ...d, code: e.target.value } : null)}
                onKeyDown={e => e.key === 'Enter' && confirmDelete()}
                placeholder="000000"
                autoFocus
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-center text-lg font-mono text-slate-200 tracking-widest focus:outline-none focus:border-indigo-500/50"
              />
              {deleteOtp.error && <p className="text-red-400 text-xs mt-2">{deleteOtp.error}</p>}
            </div>
            <div className="flex justify-end gap-2 px-4 py-3 border-t border-slate-800">
              <button onClick={() => setDeleteOtp(null)} className="px-3 py-1.5 text-slate-400 hover:text-slate-100 text-sm">취소</button>
              <button onClick={confirmDelete} disabled={deleteOtp.loading || deleteOtp.code.length < 6}
                className="px-4 py-1.5 bg-red-600 hover:bg-red-500 text-white rounded-lg text-sm disabled:opacity-50">
                {deleteOtp.loading ? '삭제 중...' : '삭제'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
