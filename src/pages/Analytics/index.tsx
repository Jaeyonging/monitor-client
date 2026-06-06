import { useState, useEffect } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, LineChart, Line } from 'recharts'
import { TrendingUp, Users, Globe, RefreshCw, MousePointerClick, Monitor, X, ArrowLeft, Lock } from 'lucide-react'
import { getAnalyticsSites, getAnalytics, getAnalyticsIPDetail, getAnalyticsPageDetail } from '../../api'
import { useAuthStore } from '../../store/authStore'
import type { AnalyticsSite, AnalyticsData, AnalyticsIPDetail, AnalyticsPageDetail } from '../../types'

const DAYS_OPTIONS = [
  { label: '오늘', value: 1 },
  { label: '7일', value: 7 },
  { label: '14일', value: 14 },
  { label: '30일', value: 30 },
]

const tooltipStyle = {
  backgroundColor: '#1e293b', border: '1px solid #334155',
  borderRadius: '8px', color: '#e2e8f0', fontSize: 12,
}

const STATUS_COLOR: Record<string, string> = {
  '2xx': 'bg-emerald-400/15 text-emerald-400',
  '3xx': 'bg-blue-400/15 text-blue-400',
  '4xx': 'bg-amber-400/15 text-amber-400',
  '5xx': 'bg-red-400/15 text-red-400',
}

function StatCard({ icon: Icon, label, value, sub }: { icon: React.ElementType; label: string; value: string | number; sub?: string }) {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
      <div className="flex items-center gap-2 mb-2">
        <Icon size={15} className="text-slate-500" />
        <span className="text-slate-500 text-xs font-medium uppercase tracking-wider">{label}</span>
      </div>
      <p className="text-2xl font-bold text-slate-100 tabular-nums">{typeof value === 'number' ? value.toLocaleString() : value}</p>
      {sub && <p className="text-slate-600 text-xs mt-1">{sub}</p>}
    </div>
  )
}

function DetailDrawer({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-y-0 right-0 w-full max-w-lg bg-slate-900 border-l border-slate-800 z-40 flex flex-col shadow-2xl">
      <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-800">
        <button onClick={onClose} className="text-slate-500 hover:text-slate-100 transition-colors"><ArrowLeft size={16} /></button>
        <p className="text-slate-200 font-mono text-sm font-medium flex-1 truncate">{title}</p>
        <button onClick={onClose} className="text-slate-600 hover:text-slate-100 transition-colors"><X size={15} /></button>
      </div>
      <div className="flex-1 overflow-auto p-4">{children}</div>
    </div>
  )
}

function GuestBlur({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative">
      <div className="blur-sm pointer-events-none select-none">{children}</div>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="bg-slate-900/90 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-400 flex items-center gap-1.5">
          <Lock size={11} className="shrink-0" />관리자만 볼 수 있습니다
        </span>
      </div>
    </div>
  )
}

export default function Analytics() {
  const isGuest = useAuthStore(s => s.isGuest)
  const [sites, setSites] = useState<AnalyticsSite[]>([])
  const [selectedSite, setSelectedSite] = useState<string>('')
  const [days, setDays] = useState(7)
  const [data, setData] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(false)

  const [ipDetail, setIpDetail] = useState<AnalyticsIPDetail | null>(null)
  const [pageDetail, setPageDetail] = useState<AnalyticsPageDetail | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)

  useEffect(() => {
    getAnalyticsSites().then(res => {
      setSites(res.data)
      if (res.data.length > 0) setSelectedSite(res.data[0].id)
    })
  }, [])

  useEffect(() => {
    if (!selectedSite) return
    setLoading(true)
    setData(null)
    getAnalytics(selectedSite, days)
      .then(res => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [selectedSite, days])

  const openIPDetail = (ip: string) => {
    setDetailLoading(true)
    setIpDetail(null)
    setPageDetail(null)
    getAnalyticsIPDetail(selectedSite, ip, days)
      .then(r => setIpDetail(r.data))
      .finally(() => setDetailLoading(false))
  }

  const openPageDetail = (url: string) => {
    setDetailLoading(true)
    setIpDetail(null)
    setPageDetail(null)
    getAnalyticsPageDetail(selectedSite, url, days)
      .then(r => setPageDetail(r.data))
      .finally(() => setDetailLoading(false))
  }

  const avgPerDay = data && data.days > 0
    ? Math.round(data.totalRequests / data.days)
    : 0

  return (
    <div className="p-4 lg:p-6">
      <div className="flex items-center justify-between gap-3 mb-5">
        <h1 className="text-xl font-semibold text-slate-100">방문 통계</h1>
        <button onClick={() => { if (selectedSite) { setLoading(true); getAnalytics(selectedSite, days).then(r => setData(r.data)).finally(() => setLoading(false)) } }}
          className="p-2 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded-lg transition-colors">
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      <div className="flex items-center gap-1 mb-5 overflow-x-auto pb-1">
        {sites.map(site => (
          <button key={site.id} onClick={() => setSelectedSite(site.id)}
            className={`px-3.5 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${selectedSite === site.id ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/30' : 'text-slate-500 hover:text-slate-200 hover:bg-slate-800'}`}>
            {site.name}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between mb-5 flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <Globe size={14} className="text-slate-500" />
          <span className="text-slate-500 text-sm">{sites.find(s => s.id === selectedSite)?.domain}</span>
        </div>
        <div className="flex items-center gap-1">
          {DAYS_OPTIONS.map(opt => (
            <button key={opt.value} onClick={() => setDays(opt.value)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${days === opt.value ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30' : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800'}`}>
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {loading && <div className="text-center py-20 text-slate-600">분석 중...</div>}

      {!loading && data && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
            <StatCard icon={TrendingUp} label="페이지뷰" value={data.totalRequests} sub={`${days}일 합계`} />
            {isGuest ? <GuestBlur><StatCard icon={Users} label="순방문 IP" value={data.uniqueIPs} sub="고유 IP 기준" /></GuestBlur>
              : <StatCard icon={Users} label="순방문 IP" value={data.uniqueIPs} sub="고유 IP 기준" />}
            {isGuest ? <GuestBlur><StatCard icon={MousePointerClick} label="일 평균" value={avgPerDay} sub="pageviews/day" /></GuestBlur>
              : <StatCard icon={MousePointerClick} label="일 평균" value={avgPerDay} sub="pageviews/day" />}
            {isGuest ? (
              <GuestBlur>
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2"><Monitor size={15} className="text-slate-500" /><span className="text-slate-500 text-xs font-medium uppercase tracking-wider">상태코드</span></div>
                  <div className="flex flex-wrap gap-1.5 mt-1"><span className="text-xs px-2 py-0.5 rounded-md font-medium bg-slate-700 text-slate-400">2xx · ***</span></div>
                </div>
              </GuestBlur>
            ) : (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Monitor size={15} className="text-slate-500" />
                  <span className="text-slate-500 text-xs font-medium uppercase tracking-wider">상태코드</span>
                </div>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {Object.entries(data.statusGroups).filter(([,v]) => v > 0).map(([k, v]) => (
                    <span key={k} className={`text-xs px-2 py-0.5 rounded-md font-medium tabular-nums ${STATUS_COLOR[k] || 'bg-slate-700 text-slate-400'}`}>
                      {k} · {v.toLocaleString()}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 mb-5">
            <p className="text-slate-400 text-xs font-medium uppercase tracking-wider mb-4">일별 방문 ({days}일)</p>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={data.dailyStats} barGap={2}>
                <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 10 }} tickLine={false} axisLine={false} tickFormatter={v => v.slice(5)} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} tickLine={false} axisLine={false} width={36} />
                <Tooltip contentStyle={tooltipStyle} wrapperStyle={{ outline: 'none' }} cursor={{ fill: 'rgba(148,163,184,0.06)' }}
                  formatter={(v: number, name: string) => [v.toLocaleString(), name === 'requests' ? '페이지뷰' : '순방문 IP']} />
                <Legend formatter={(v) => v === 'requests' ? '페이지뷰' : '순방문 IP'} wrapperStyle={{ fontSize: 12, color: '#94a3b8' }} />
                <Bar dataKey="requests" fill="#6366f1" radius={[3,3,0,0]} />
                {!isGuest && <Bar dataKey="uniqueIPs" fill="#10b981" radius={[3,3,0,0]} />}
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
            <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
                <h2 className="text-slate-200 font-medium text-sm">Top 페이지</h2>
                <span className="text-slate-600 text-xs">클릭 시 상세보기 · 조회 수</span>
              </div>
              <div className="divide-y divide-slate-800/60">
                {data.topPages.slice(0, 10).map((p, i) => (
                  <button key={i} onClick={() => openPageDetail(p.url)}
                    className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-slate-800/40 transition-colors text-left">
                    <span className="text-slate-700 text-xs font-mono w-5 shrink-0 tabular-nums">{i + 1}</span>
                    <span className="text-slate-300 font-mono text-xs flex-1 truncate">{p.url}</span>
                    <span className="text-indigo-400 font-mono text-xs font-medium tabular-nums shrink-0">{p.count.toLocaleString()}</span>
                  </button>
                ))}
                {data.topPages.length === 0 && <p className="px-4 py-6 text-center text-slate-600 text-xs">데이터 없음</p>}
              </div>
            </div>

            {isGuest ? (
              <GuestBlur>
                <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-800"><h2 className="text-slate-200 font-medium text-sm">Top IP</h2></div>
                  <div className="divide-y divide-slate-800/60">
                    {['***.***.***.***', '***.***.***.***', '***.***.***.***'].map((ip, i) => (
                      <div key={i} className="flex items-center gap-3 px-4 py-2.5">
                        <span className="text-slate-700 text-xs font-mono w-5">{i + 1}</span>
                        <span className="text-slate-300 font-mono text-xs flex-1">{ip}</span>
                        <span className="text-slate-400 font-mono text-xs">*** 건</span>
                      </div>
                    ))}
                  </div>
                </div>
              </GuestBlur>
            ) : (
              <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
                  <h2 className="text-slate-200 font-medium text-sm">Top IP</h2>
                  <span className="text-slate-600 text-xs">클릭 시 상세보기 · 페이지 요청 수</span>
                </div>
                <div className="divide-y divide-slate-800/60">
                  {data.topIPs.map((item, i) => (
                    <button key={i} onClick={() => openIPDetail(item.ip)}
                      className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-slate-800/40 transition-colors text-left">
                      <span className="text-slate-700 text-xs font-mono w-5 shrink-0 tabular-nums">{i + 1}</span>
                      <span className="text-slate-300 font-mono text-xs flex-1">{item.ip}</span>
                      <div className="shrink-0 flex items-center gap-2">
                        <div className="h-1.5 w-16 bg-slate-800 rounded-full overflow-hidden">
                          <div className="h-full bg-emerald-500/60 rounded-full"
                            style={{ width: `${Math.round((item.count / data.topIPs[0].count) * 100)}%` }} />
                        </div>
                        <span className="text-slate-400 font-mono text-xs tabular-nums w-14 text-right">
                          {item.count.toLocaleString()}<span className="text-slate-600 ml-0.5">건</span>
                        </span>
                      </div>
                    </button>
                  ))}
                  {data.topIPs.length === 0 && <p className="px-4 py-6 text-center text-slate-600 text-xs">데이터 없음</p>}
                </div>
              </div>
            )}
          </div>

          {isGuest ? (
            <GuestBlur>
              <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-800"><h2 className="text-slate-200 font-medium text-sm">User Agent</h2></div>
                <div className="divide-y divide-slate-800/60">
                  {['Mozilla/5.0 (***)', 'Mozilla/5.0 (***)'].map((a, i) => (
                    <div key={i} className="flex items-center gap-3 px-4 py-2.5">
                      <span className="text-slate-700 text-xs font-mono w-5">{i + 1}</span>
                      <span className="text-slate-400 text-xs flex-1 truncate font-mono">{a}</span>
                      <span className="text-slate-500 font-mono text-xs">***</span>
                    </div>
                  ))}
                </div>
              </div>
            </GuestBlur>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-800">
                <h2 className="text-slate-200 font-medium text-sm">User Agent</h2>
              </div>
              <div className="divide-y divide-slate-800/60">
                {data.topAgents.map((a, i) => (
                  <div key={i} className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-800/30 transition-colors">
                    <span className="text-slate-700 text-xs font-mono w-5 shrink-0 tabular-nums">{i + 1}</span>
                    <span className="text-slate-400 text-xs flex-1 truncate font-mono">{a.agent}</span>
                    <span className="text-slate-500 font-mono text-xs tabular-nums shrink-0">{a.count.toLocaleString()}</span>
                  </div>
                ))}
                {data.topAgents.length === 0 && <p className="px-4 py-6 text-center text-slate-600 text-xs">데이터 없음</p>}
              </div>
            </div>
          )}
        </>
      )}

      {!loading && !data && selectedSite && <div className="text-center py-20 text-slate-600">데이터를 불러올 수 없습니다.</div>}

      {/* IP 상세 Drawer */}
      {(ipDetail || (detailLoading && !pageDetail)) && (
        <DetailDrawer title={ipDetail ? `IP: ${ipDetail.ip}` : '로딩 중...'} onClose={() => setIpDetail(null)}>
          {detailLoading && <div className="text-center py-12 text-slate-600">조회 중...</div>}
          {ipDetail && (
            <>
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="bg-slate-800 rounded-xl p-3">
                  <p className="text-slate-500 text-xs mb-1">총 요청</p>
                  <p className="text-slate-100 text-xl font-bold">{ipDetail.totalRequests.toLocaleString()}</p>
                </div>
                <div className="bg-slate-800 rounded-xl p-3">
                  <p className="text-slate-500 text-xs mb-1">방문 일수</p>
                  <p className="text-slate-100 text-xl font-bold">{ipDetail.daily.length}일</p>
                </div>
              </div>
              {ipDetail.daily.length > 1 && (
                <div className="mb-4">
                  <p className="text-slate-500 text-xs mb-2">일별 방문 수</p>
                  <ResponsiveContainer width="100%" height={100}>
                    <LineChart data={ipDetail.daily}>
                      <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 9 }} tickLine={false} axisLine={false} tickFormatter={v=>v.slice(5)} />
                      <YAxis hide />
                      <Tooltip contentStyle={tooltipStyle} wrapperStyle={{ outline: 'none' }} cursor={false} />
                      <Line type="monotone" dataKey="count" stroke="#6366f1" dot={false} strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
              <p className="text-slate-500 text-xs mb-2">방문한 페이지</p>
              <div className="bg-slate-800 rounded-xl overflow-hidden mb-4">
                {ipDetail.topPages.map((p, i) => (
                  <div key={i} className="flex items-center gap-3 px-3 py-2 border-b border-slate-700/50 last:border-0">
                    <span className="text-slate-600 text-xs w-4">{i+1}</span>
                    <span className="text-slate-300 font-mono text-xs flex-1 truncate">{p.url}</span>
                    <span className="text-indigo-400 text-xs">{p.count}</span>
                  </div>
                ))}
              </div>
              {ipDetail.agents.length > 0 && (
                <>
                  <p className="text-slate-500 text-xs mb-2">사용한 User Agent</p>
                  <div className="space-y-1">
                    {ipDetail.agents.map((a, i) => (
                      <p key={i} className="text-slate-500 font-mono text-xs bg-slate-800 rounded px-2 py-1 truncate">{a}</p>
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </DetailDrawer>
      )}

      {/* 페이지 상세 Drawer */}
      {(pageDetail || (detailLoading && !ipDetail)) && (
        <DetailDrawer title={pageDetail ? `페이지: ${pageDetail.url}` : '로딩 중...'} onClose={() => setPageDetail(null)}>
          {detailLoading && <div className="text-center py-12 text-slate-600">조회 중...</div>}
          {pageDetail && (
            <>
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="bg-slate-800 rounded-xl p-3">
                  <p className="text-slate-500 text-xs mb-1">총 조회 수</p>
                  <p className="text-slate-100 text-xl font-bold">{pageDetail.totalRequests.toLocaleString()}</p>
                </div>
                <div className="bg-slate-800 rounded-xl p-3">
                  <p className="text-slate-500 text-xs mb-1">방문 IP</p>
                  <p className="text-slate-100 text-xl font-bold">{pageDetail.topIPs.length}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 mb-4">
                {Object.entries(pageDetail.statusGroups).filter(([,v])=>v>0).map(([k,v])=>(
                  <span key={k} className={`text-xs px-2 py-0.5 rounded-md font-medium ${STATUS_COLOR[k] || 'bg-slate-700 text-slate-400'}`}>
                    {k} · {v.toLocaleString()}
                  </span>
                ))}
              </div>
              {pageDetail.daily.length > 1 && (
                <div className="mb-4">
                  <p className="text-slate-500 text-xs mb-2">일별 조회 수</p>
                  <ResponsiveContainer width="100%" height={100}>
                    <LineChart data={pageDetail.daily}>
                      <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 9 }} tickLine={false} axisLine={false} tickFormatter={v=>v.slice(5)} />
                      <YAxis hide />
                      <Tooltip contentStyle={tooltipStyle} wrapperStyle={{ outline: 'none' }} cursor={false} />
                      <Line type="monotone" dataKey="count" stroke="#10b981" dot={false} strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
              <p className="text-slate-500 text-xs mb-2">방문한 IP</p>
              <div className="bg-slate-800 rounded-xl overflow-hidden">
                {pageDetail.topIPs.map((item, i) => (
                  <div key={i} className="flex items-center gap-3 px-3 py-2 border-b border-slate-700/50 last:border-0">
                    <span className="text-slate-600 text-xs w-4">{i+1}</span>
                    <span className="text-slate-300 font-mono text-xs flex-1">{item.ip}</span>
                    <span className="text-emerald-400 text-xs">{item.count}건</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </DetailDrawer>
      )}
    </div>
  )
}
