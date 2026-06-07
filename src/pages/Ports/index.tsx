import { useState, useEffect } from 'react'
import {
  Network, Plus, Trash2, RefreshCw, ExternalLink, Wand2,
  CheckCircle2, XCircle, AlertTriangle, Radio, Lock,
} from 'lucide-react'
import {
  getProjects, scanPorts, createProject, applyProject, deleteProject,
} from '../../api'
import { useAuthStore } from '../../store/authStore'
import type { Project, ListeningPort } from '../../types'

const emptyForm = { name: '', subdomain: '', port: '', description: '' }
const SERVER_IP = '175.113.243.114'

function Badge({ ok, on, off }: { ok: boolean; on: string; off: string }) {
  return ok ? (
    <span className="inline-flex items-center gap-1 text-emerald-400 text-xs font-medium">
      <CheckCircle2 size={13} /> {on}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-slate-600 text-xs font-medium">
      <XCircle size={13} /> {off}
    </span>
  )
}

export default function Ports() {
  const [projects, setProjects] = useState<Project[]>([])
  const [listening, setListening] = useState<ListeningPort[]>([])
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const isGuest = useAuthStore(s => s.isGuest)

  const load = () => {
    if (isGuest) return
    setLoading(true)
    Promise.all([getProjects(), scanPorts()])
      .then(([p, s]) => {
        setProjects(Array.isArray(p.data) ? p.data : [])
        setListening(Array.isArray(s.data?.listening) ? s.data.listening : [])
      })
      .catch(() => { setProjects([]); setListening([]) })
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const suggest = async () => {
    const { data } = await scanPorts()
    setListening(Array.isArray(data?.listening) ? data.listening : [])
    if (data?.suggestedPort) setForm(f => ({ ...f, port: String(data.suggestedPort) }))
  }

  const submit = async () => {
    setError(''); setNotice('')
    if (!form.name || !form.subdomain || !form.port) {
      return setError('이름, 서브도메인, 포트를 입력하세요.')
    }
    setSubmitting(true)
    try {
      const { data } = await createProject({
        name: form.name,
        subdomain: form.subdomain,
        port: parseInt(form.port, 10),
        description: form.description || undefined,
      })
      if (data.warning) setNotice(data.warning)
      else setNotice(`${data.domain} 등록 완료 — Apache·SSL·헬스체크 자동 설정됨. 마지막으로 Gabia에 A 레코드(${SERVER_IP})를 추가하면 연결됩니다.`)
      setForm(emptyForm)
      load()
    } catch (e: unknown) {
      setError((e as { response?: { data?: { error?: string } } }).response?.data?.error || '등록 오류')
    } finally {
      setSubmitting(false)
    }
  }

  const reapply = async (p: Project) => {
    setError(''); setNotice('')
    try {
      await applyProject(p.id)
      setNotice(`${p.domain} Apache 재적용 완료`)
      load()
    } catch (e: unknown) {
      setError((e as { response?: { data?: { error?: string } } }).response?.data?.error || '재적용 오류')
    }
  }

  const remove = async (p: Project) => {
    if (!confirm(`'${p.name}' (${p.domain}) 프로젝트를 삭제할까요?\nApache 설정과 헬스체크도 함께 제거됩니다.`)) return
    setError(''); setNotice('')
    try {
      const { data } = await deleteProject(p.id)
      setNotice(data.warning || `${p.domain} 삭제 완료`)
      load()
    } catch (e: unknown) {
      setError((e as { response?: { data?: { error?: string } } }).response?.data?.error || '삭제 오류')
    }
  }

  const usedPorts = new Set(listening.map(l => l.port))

  // 게스트: 콘텐츠를 흐리게(블러) 처리하고 잠금 오버레이 표시 (데이터는 아예 불러오지 않음)
  if (isGuest) {
    return (
      <div className="p-4 lg:p-6">
        <div className="flex items-center gap-2 mb-5">
          <Network size={20} className="text-indigo-400" />
          <h1 className="text-xl font-semibold text-slate-100">포트 / 프로젝트 관리</h1>
        </div>
        <div className="relative">
          {/* 블러 처리된 더미 콘텐츠 */}
          <div className="blur-md select-none pointer-events-none" aria-hidden="true">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 mb-5 h-32" />
            <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="flex items-center gap-4 px-4 py-4 border-b border-slate-800/60">
                  <div className="h-3 bg-slate-800 rounded w-32" />
                  <div className="h-3 bg-slate-800 rounded w-40" />
                  <div className="h-3 bg-slate-800 rounded w-12" />
                  <div className="h-3 bg-slate-800 rounded w-20 ml-auto" />
                </div>
              ))}
            </div>
          </div>
          {/* 잠금 오버레이 */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="bg-slate-900/90 border border-slate-700 rounded-2xl px-8 py-10 text-center backdrop-blur-sm">
              <div className="w-12 h-12 rounded-full bg-amber-500/15 flex items-center justify-center mx-auto mb-4">
                <Lock size={22} className="text-amber-400" />
              </div>
              <p className="text-slate-100 font-medium text-sm">게스트는 볼 수 없는 페이지입니다</p>
              <p className="text-slate-500 text-xs mt-1.5">포트 / 프로젝트 관리는 로그인한 사용자만 이용할 수 있습니다.</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 lg:p-6">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <Network size={20} className="text-indigo-400" />
          <h1 className="text-xl font-semibold text-slate-100">포트 / 프로젝트 관리</h1>
        </div>
        <button onClick={load} className="p-2 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded-lg transition-colors">
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {notice && (
        <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-3 mb-4 text-emerald-400 text-sm flex items-start gap-2">
          <CheckCircle2 size={15} className="mt-0.5 shrink-0" /> {notice}
        </div>
      )}
      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3 mb-4 text-red-400 text-sm flex items-start gap-2">
          <AlertTriangle size={15} className="mt-0.5 shrink-0" /> {error}
        </div>
      )}

      {/* 등록 폼 */}
      {!isGuest && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 mb-5">
          <p className="text-slate-300 text-sm font-medium mb-3 flex items-center gap-2">
            <Plus size={15} className="text-indigo-400" /> 새 프로젝트 등록
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="text-slate-500 text-xs mb-1 block">프로젝트 이름</label>
              <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                placeholder="여행 추천"
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500/50" />
            </div>
            <div>
              <label className="text-slate-500 text-xs mb-1 block">서브도메인</label>
              <div className="flex items-center bg-slate-800 border border-slate-700 rounded-lg focus-within:border-indigo-500/50">
                <input value={form.subdomain} onChange={e => setForm(f => ({ ...f, subdomain: e.target.value.toLowerCase() }))}
                  placeholder="travel"
                  className="w-full bg-transparent px-3 py-2 text-sm text-slate-200 focus:outline-none min-w-0" />
                <span className="text-slate-600 text-xs pr-3 whitespace-nowrap">.jaeyonging.com</span>
              </div>
            </div>
            <div>
              <label className="text-slate-500 text-xs mb-1 block">포트</label>
              <div className="flex gap-2">
                <input type="number" value={form.port} onChange={e => setForm(f => ({ ...f, port: e.target.value }))}
                  placeholder="5011"
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500/50" />
                <button onClick={suggest} title="빈 포트 추천"
                  className="px-2.5 bg-slate-800 border border-slate-700 rounded-lg text-indigo-400 hover:bg-slate-700 transition-colors shrink-0">
                  <Wand2 size={15} />
                </button>
              </div>
            </div>
            <div>
              <label className="text-slate-500 text-xs mb-1 block">설명 (선택)</label>
              <input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                placeholder="여행지 추천 서비스"
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500/50" />
            </div>
          </div>
          {form.port && usedPorts.has(parseInt(form.port, 10)) && (
            <p className="text-amber-400 text-xs mt-2 flex items-center gap-1">
              <AlertTriangle size={12} /> 포트 {form.port} 는 이미 사용 중입니다.
            </p>
          )}
          <div className="flex justify-end mt-3">
            <button onClick={submit} disabled={submitting}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50 flex items-center gap-2">
              <Plus size={15} /> {submitting ? '등록 중...' : '등록 + 자동 설정'}
            </button>
          </div>
          <p className="text-slate-600 text-xs mt-2">
            등록 시 Apache vhost(:80 리다이렉트 + :443 SSL 프록시) 생성 → 사이트 활성화 → reload, 헬스체크 자동 등록까지 한 번에 처리됩니다.
          </p>
          <p className="text-amber-400/70 text-xs mt-1 flex items-center gap-1.5">
            <AlertTriangle size={12} className="shrink-0" />
            DNS는 자동이 아닙니다 — Gabia에서 <span className="font-mono text-amber-400">서브도메인 → A → {SERVER_IP}</span> 레코드를 직접 추가해야 연결됩니다.
          </p>
        </div>
      )}

      {/* 프로젝트 목록 */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[640px]">
            <thead>
              <tr className="border-b border-slate-800">
                <th className="text-left px-4 py-3 text-slate-500 text-xs font-medium">프로젝트</th>
                <th className="text-left px-4 py-3 text-slate-500 text-xs font-medium">도메인</th>
                <th className="text-left px-4 py-3 text-slate-500 text-xs font-medium">포트</th>
                <th className="text-left px-4 py-3 text-slate-500 text-xs font-medium">프로세스</th>
                <th className="text-left px-4 py-3 text-slate-500 text-xs font-medium">Apache</th>
                <th className="text-left px-4 py-3 text-slate-500 text-xs font-medium">헬스</th>
                <th className="text-right px-4 py-3 text-slate-500 text-xs font-medium">액션</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {projects.map(p => (
                <tr key={p.id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="px-4 py-3">
                    <div className="text-slate-200 font-medium">{p.name}</div>
                    {p.description && <div className="text-slate-600 text-xs mt-0.5">{p.description}</div>}
                  </td>
                  <td className="px-4 py-3">
                    <a href={`https://${p.domain}`} target="_blank" rel="noreferrer"
                      className="text-indigo-400 hover:text-indigo-300 font-mono text-xs inline-flex items-center gap-1">
                      {p.domain} <ExternalLink size={11} />
                    </a>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-slate-300 font-mono text-xs">{p.port}</span>
                  </td>
                  <td className="px-4 py-3">
                    {p.listening ? (
                      <span className="inline-flex items-center gap-1 text-emerald-400 text-xs">
                        <Radio size={12} /> {p.process || 'LISTEN'}{p.pid ? ` (${p.pid})` : ''}
                      </span>
                    ) : (
                      <span className="text-slate-600 text-xs">미실행</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <Badge ok={p.apache_enabled} on="활성" off="미적용" />
                  </td>
                  <td className="px-4 py-3">
                    {p.is_healthy === null ? (
                      <span className="text-slate-600 text-xs">대기</span>
                    ) : p.is_healthy ? (
                      <span className="inline-flex items-center gap-1 text-emerald-400 text-xs">
                        <CheckCircle2 size={13} /> {p.last_status || 'OK'}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-red-400 text-xs">
                        <XCircle size={13} /> {p.last_status || 'DOWN'}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      {!isGuest && (
                        <>
                          <button onClick={() => reapply(p)} title="Apache 재적용"
                            className="p-1.5 text-slate-500 hover:text-indigo-400 hover:bg-slate-800 rounded-lg transition-colors">
                            <RefreshCw size={14} />
                          </button>
                          <button onClick={() => remove(p)} title="삭제"
                            className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-slate-800 rounded-lg transition-colors">
                            <Trash2 size={14} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && projects.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-slate-600 text-sm">
                    등록된 프로젝트가 없습니다. 위에서 새 프로젝트를 등록해보세요.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 현재 LISTEN 중인 포트 (참고용) */}
      {listening.length > 0 && (
        <div className="mt-5">
          <p className="text-slate-500 text-xs font-medium uppercase tracking-wider mb-2">현재 LISTEN 중인 포트</p>
          <div className="flex flex-wrap gap-2">
            {listening.map(l => (
              <span key={`${l.address}:${l.port}`}
                className="inline-flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 text-xs">
                <span className="text-slate-300 font-mono">{l.port}</span>
                {l.process && <span className="text-slate-600">{l.process}</span>}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
