import { useState, useEffect } from 'react'
import { Shield, RefreshCw, Wifi, Network, AlertTriangle, UserCheck, Lock, Server, X, ChevronRight } from 'lucide-react'
import { getSecurityData } from '../../api'
import { useAuthStore } from '../../store/authStore'
import type { SecurityData } from '../../types'

type DrawerType = 'connections' | 'failed' | null

function StatCard({ icon: Icon, label, value, color = 'text-slate-100', clickable, onClick }: {
  icon: React.ElementType; label: string; value: string | number
  color?: string; clickable?: boolean; onClick?: () => void
}) {
  return (
    <button
      onClick={onClick}
      disabled={!clickable}
      className={`bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center gap-4 text-left w-full transition-colors ${clickable ? 'hover:border-slate-700 hover:bg-slate-800/50 cursor-pointer' : 'cursor-default'}`}
    >
      <div className="p-2.5 bg-slate-800 rounded-lg">
        <Icon size={18} className="text-slate-400" />
      </div>
      <div className="flex-1">
        <p className="text-slate-500 text-xs">{label}</p>
        <p className={`text-lg font-semibold tabular-nums ${color}`}>{value}</p>
      </div>
      {clickable && <ChevronRight size={14} className="text-slate-600 shrink-0" />}
    </button>
  )
}

function Drawer({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="flex-1 bg-black/50" onClick={onClose} />
      <div className="w-full sm:w-[600px] bg-slate-950 border-l border-slate-800 flex flex-col h-full">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 shrink-0">
          <h2 className="text-slate-100 font-medium">{title}</h2>
          <button onClick={onClose} className="p-1.5 text-slate-500 hover:text-slate-100 hover:bg-slate-800 rounded-lg transition-colors">
            <X size={16} />
          </button>
        </div>
        <div className="flex-1 overflow-auto">{children}</div>
      </div>
    </div>
  )
}

export default function Security() {
  const [data, setData] = useState<SecurityData | null>(null)
  const [loading, setLoading] = useState(false)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const [drawer, setDrawer] = useState<DrawerType>(null)
  const isGuest = useAuthStore(s => s.isGuest)

  if (isGuest) {
    return (
      <div className="p-4 lg:p-6 flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Shield size={40} className="text-slate-700 mx-auto mb-3" />
          <p className="text-slate-400 font-medium">보안 정보는 관리자만 볼 수 있습니다.</p>
          <p className="text-slate-600 text-sm mt-1">서버 IP, 포트, 접속 기록 등 민감한 정보를 포함합니다.</p>
        </div>
      </div>
    )
  }

  async function load() {
    setLoading(true)
    try {
      const res = await getSecurityData()
      setData(res.data)
      setLastUpdated(new Date())
    } catch {}
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  return (
    <div className="p-4 lg:p-6">
      <div className="flex items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-xl font-semibold text-slate-100">보안</h1>
          {lastUpdated && <p className="text-slate-500 text-sm mt-1">마지막 업데이트: {lastUpdated.toLocaleTimeString('ko-KR')}</p>}
        </div>
        <button onClick={load} disabled={loading}
          className="flex items-center gap-2 px-3 py-2 bg-slate-800 border border-slate-700 text-slate-400 hover:text-slate-100 rounded-lg text-sm transition-colors disabled:opacity-50">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          새로고침
        </button>
      </div>

      {!data && loading && <div className="text-center py-20 text-slate-600">불러오는 중...</div>}

      {data && (
        <>
          {/* 요약 카드 */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
            <StatCard icon={Network} label="열린 포트" value={data.openPorts.length} />
            <StatCard
              icon={Wifi} label="활성 연결" value={data.activeConnections}
              clickable onClick={() => setDrawer('connections')}
            />
            <StatCard
              icon={AlertTriangle} label="로그인 실패 (기록)"
              value={data.failedLogins > 0 ? `${data.failedLogins}+` : '0'}
              color={data.failedLogins > 20 ? 'text-red-400' : data.failedLogins > 5 ? 'text-amber-400' : 'text-slate-100'}
              clickable onClick={() => setDrawer('failed')}
            />
            <StatCard
              icon={Shield} label="방화벽 (UFW)"
              value={data.ufwStatus === 'active' ? '활성' : data.ufwStatus === 'inactive' ? '비활성' : data.ufwStatus}
              color={data.ufwStatus === 'active' ? 'text-emerald-400' : 'text-amber-400'}
            />
          </div>

          {/* Fail2ban */}
          {data.fail2banJails.length > 0 && (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 mb-5">
              <div className="flex items-center gap-2 mb-3">
                <Lock size={15} className="text-indigo-400" />
                <h2 className="text-slate-200 font-medium text-sm">Fail2ban</h2>
              </div>
              <div className="flex flex-wrap gap-2">
                {data.fail2banJails.map(jail => (
                  <div key={jail.name} className="flex items-center gap-2 bg-slate-800 rounded-lg px-3 py-2">
                    <span className="text-slate-300 text-sm">{jail.name}</span>
                    <span className={`text-xs font-mono font-semibold tabular-nums ${jail.banned > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                      {jail.banned > 0 ? `${jail.banned} 차단` : '정상'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* 열린 포트 */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
              <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-800">
                <Server size={15} className="text-slate-400" />
                <h2 className="text-slate-200 font-medium text-sm">리스닝 포트 (TCP)</h2>
                <span className="ml-auto text-xs text-slate-600">{data.openPorts.length}개</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-800/40">
                      <th className="text-left px-4 py-2 text-slate-500 text-xs font-medium">포트</th>
                      <th className="text-left px-4 py-2 text-slate-500 text-xs font-medium">주소</th>
                      <th className="text-left px-4 py-2 text-slate-500 text-xs font-medium">프로세스</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.openPorts.map((p, i) => (
                      <tr key={i} className="border-t border-slate-800/60 hover:bg-slate-800/30 transition-colors">
                        <td className="px-4 py-2 font-mono text-indigo-400 font-semibold tabular-nums">{p.port}</td>
                        <td className="px-4 py-2 text-slate-500 font-mono text-xs">{p.address || '*'}</td>
                        <td className="px-4 py-2 text-xs">
                          <span className="text-slate-300">{p.process || '–'}</span>
                          {p.pid && <span className="text-slate-600 font-mono ml-1.5">({p.pid})</span>}
                        </td>
                      </tr>
                    ))}
                    {data.openPorts.length === 0 && (
                      <tr><td colSpan={3} className="px-4 py-6 text-center text-slate-600 text-xs">정보 없음</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 최근 로그인 */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
              <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-800">
                <UserCheck size={15} className="text-slate-400" />
                <h2 className="text-slate-200 font-medium text-sm">최근 로그인</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-800/40">
                      <th className="text-left px-4 py-2 text-slate-500 text-xs font-medium">사용자</th>
                      <th className="text-left px-4 py-2 text-slate-500 text-xs font-medium">터미널</th>
                      <th className="text-left px-4 py-2 text-slate-500 text-xs font-medium">접속지</th>
                      <th className="text-left px-4 py-2 text-slate-500 text-xs font-medium">시간</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentLogins.map((l, i) => (
                      <tr key={i} className="border-t border-slate-800/60 hover:bg-slate-800/30 transition-colors">
                        <td className="px-4 py-2 text-slate-200 font-medium text-xs">{l.user}</td>
                        <td className="px-4 py-2 text-slate-500 font-mono text-xs">{l.terminal}</td>
                        <td className="px-4 py-2 text-slate-400 font-mono text-xs">{l.from || '–'}</td>
                        <td className="px-4 py-2 text-slate-500 text-xs">{l.time}</td>
                      </tr>
                    ))}
                    {data.recentLogins.length === 0 && (
                      <tr><td colSpan={4} className="px-4 py-6 text-center text-slate-600 text-xs">정보 없음</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}

      {/* 활성 연결 드로어 */}
      {drawer === 'connections' && data && (
        <Drawer title={`활성 연결 (${data.activeConnectionsList.length}개)`} onClose={() => setDrawer(null)}>
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-slate-900">
              <tr className="bg-slate-800/60">
                <th className="text-left px-4 py-2.5 text-slate-500 text-xs font-medium">로컬</th>
                <th className="text-left px-4 py-2.5 text-slate-500 text-xs font-medium">원격</th>
                <th className="text-left px-4 py-2.5 text-slate-500 text-xs font-medium">프로세스</th>
              </tr>
            </thead>
            <tbody>
              {data.activeConnectionsList.length === 0 ? (
                <tr><td colSpan={3} className="px-4 py-8 text-center text-slate-600 text-xs">활성 연결 없음</td></tr>
              ) : data.activeConnectionsList.map((c, i) => (
                <tr key={i} className="border-t border-slate-800/60 hover:bg-slate-800/30 transition-colors">
                  <td className="px-4 py-2.5 font-mono text-xs text-slate-400">{c.local}</td>
                  <td className="px-4 py-2.5 font-mono text-xs text-indigo-400">{c.remote}</td>
                  <td className="px-4 py-2.5 text-xs">
                    <span className="text-slate-300">{c.process || '–'}</span>
                    {c.pid && <span className="text-slate-600 font-mono ml-1.5">({c.pid})</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Drawer>
      )}

      {/* 로그인 실패 드로어 */}
      {drawer === 'failed' && data && (
        <Drawer title={`로그인 실패 기록 (최근 ${data.failedLoginsList.length}건)`} onClose={() => setDrawer(null)}>
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-slate-900">
              <tr className="bg-slate-800/60">
                <th className="text-left px-4 py-2.5 text-slate-500 text-xs font-medium">시간</th>
                <th className="text-left px-4 py-2.5 text-slate-500 text-xs font-medium">유형</th>
                <th className="text-left px-4 py-2.5 text-slate-500 text-xs font-medium">사용자</th>
                <th className="text-left px-4 py-2.5 text-slate-500 text-xs font-medium">IP</th>
              </tr>
            </thead>
            <tbody>
              {data.failedLoginsList.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-600 text-xs">기록 없음</td></tr>
              ) : data.failedLoginsList.map((f, i) => (
                <tr key={i} className="border-t border-slate-800/60 hover:bg-slate-800/30 transition-colors">
                  <td className="px-4 py-2.5 text-slate-500 text-xs font-mono">{f.time}</td>
                  <td className="px-4 py-2.5">
                    <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${f.type === 'Failed password' ? 'bg-red-400/10 text-red-400' : f.type === 'Invalid user' ? 'bg-amber-400/10 text-amber-400' : 'bg-slate-700 text-slate-400'}`}>
                      {f.type}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-slate-300 text-xs font-mono">{f.user || '–'}</td>
                  <td className="px-4 py-2.5 text-slate-400 text-xs font-mono">{f.ip || '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Drawer>
      )}
    </div>
  )
}
