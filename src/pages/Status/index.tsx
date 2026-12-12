import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Server, CheckCircle2, AlertTriangle, XCircle, HelpCircle, LogIn, RefreshCw } from 'lucide-react'
import { getPublicStatus } from '../../api'
import { usePolling } from '../../hooks/usePolling'
import type { StatusData, StatusDay, StatusService, StatusCommonOutage } from '../../types'

const OVERALL = {
  operational:    { label: '모든 서비스 정상 작동 중', icon: CheckCircle2,  color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', dot: 'bg-emerald-400' },
  partial_outage: { label: '일부 서비스 장애',         icon: AlertTriangle, color: 'text-amber-400',   bg: 'bg-amber-500/10',   border: 'border-amber-500/20',   dot: 'bg-amber-400' },
  major_outage:   { label: '전체 서비스 장애',         icon: XCircle,       color: 'text-red-400',     bg: 'bg-red-500/10',     border: 'border-red-500/20',     dot: 'bg-red-400' },
  unknown:        { label: '상태 확인 중',             icon: HelpCircle,    color: 'text-slate-400',   bg: 'bg-slate-500/10',   border: 'border-slate-700',      dot: 'bg-slate-500' },
} as const

const SERVICE_STATUS = {
  operational: { label: '정상',   color: 'text-emerald-400' },
  down:        { label: '장애',   color: 'text-red-400' },
  unknown:     { label: '확인 중', color: 'text-slate-500' },
} as const

const DAY_COLOR: Record<StatusDay['status'], string> = {
  operational: 'bg-emerald-500',
  degraded:    'bg-amber-500',
  partial:     'bg-orange-500',
  down:        'bg-red-500',
  nodata:      'bg-slate-800',
}

// 화면 폭에 따라 표시할 일수 (오른쪽 = 오늘 기준으로 뒤에서부터 자름)
function useVisibleDays() {
  const [count, setCount] = useState(() => pick(typeof window === 'undefined' ? 1200 : window.innerWidth))

  function pick(w: number) {
    if (w < 480) return 30
    if (w < 768) return 45
    if (w < 1100) return 60
    return 90
  }

  useEffect(() => {
    const onResize = () => setCount(pick(window.innerWidth))
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  return count
}

function formatDate(date: string) {
  const [, m, d] = date.split('-')
  return `${Number(m)}월 ${Number(d)}일`
}

function DayTooltip({ day, align }: { day: StatusDay; align: 'left' | 'center' | 'right' }) {
  const pos =
    align === 'left' ? 'left-0' :
    align === 'right' ? 'right-0' :
    'left-1/2 -translate-x-1/2'

  return (
    <div className={`pointer-events-none absolute bottom-full mb-2 z-20 ${pos}`}>
      <div className="w-max max-w-[280px] rounded-lg bg-slate-800 border border-slate-700 px-3 py-2 text-[11px] shadow-xl">
        <p className="text-slate-200 font-medium">{formatDate(day.date)}</p>

        {day.total === 0 ? (
          <p className="text-slate-500 mt-0.5">기록 없음</p>
        ) : (
          <p className="text-slate-400 mt-0.5">
            가동률 {day.uptime?.toFixed(2)}%
            <span className="text-slate-600"> · 점검 {day.total.toLocaleString()}회</span>
            {day.down > 0 && <span className="text-red-400"> · 실패 {day.down}회</span>}
          </p>
        )}

        {day.incidents.length > 0 && (
          <div className="mt-2 pt-2 border-t border-slate-700 flex flex-col gap-1.5">
            {day.incidents.map((inc, i) => (
              <div key={i}>
                <p className="text-slate-300 whitespace-nowrap">
                  <span className="text-slate-500 tabular-nums">
                    {inc.start === inc.end ? inc.start : `${inc.start}~${inc.end}`}
                  </span>
                  {' '}
                  <span className="text-amber-400">{inc.reason}</span>
                  {inc.count > 1 && <span className="text-slate-500"> · {inc.count}회</span>}
                  {inc.common && <span className="ml-1.5 rounded bg-slate-700 px-1 py-px text-[10px] text-slate-300">공통 장애</span>}
                </p>
                {inc.detail && (
                  <p className="text-slate-500 font-mono text-[10px] mt-0.5 break-all">{inc.detail}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function ServiceRow({ service, visibleDays }: { service: StatusService; visibleDays: number }) {
  // 터치 기기에는 hover가 없어서 탭으로도 상세를 열 수 있게 한다
  const [openDate, setOpenDate] = useState<string | null>(null)
  const days = service.days.slice(-visibleDays)
  const meta = SERVICE_STATUS[service.status]

  return (
    <div className="px-4 sm:px-5 py-4 border-b border-slate-800 last:border-b-0">
      <div className="flex items-start justify-between gap-3 mb-2.5">
        <div className="flex items-start gap-2 min-w-0">
          <span className={`w-1.5 h-1.5 rounded-full shrink-0 mt-[7px] ${service.status === 'operational' ? 'bg-emerald-400' : service.status === 'down' ? 'bg-red-400' : 'bg-slate-600'}`} />
          <div className="min-w-0">
            <p className="text-slate-200 text-sm font-medium truncate">{service.name}</p>
            {service.domain && (
              <p className="text-slate-600 text-[11px] font-mono truncate">{service.domain}</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0 mt-0.5">
          {service.responseTime != null && service.status === 'operational' && (
            <span className="text-slate-600 text-xs tabular-nums hidden sm:inline">{service.responseTime}ms</span>
          )}
          <span className={`text-xs font-medium ${meta.color}`}>{meta.label}</span>
        </div>
      </div>

      <div className="flex items-stretch gap-[2px] h-8">
        {days.map((day, i) => {
          const align = i < 6 ? 'left' : i > days.length - 7 ? 'right' : 'center'
          const open = openDate === day.date
          return (
            <button
              key={day.date}
              type="button"
              onClick={() => setOpenDate(open ? null : day.date)}
              className="group relative flex-1 min-w-0"
              aria-label={`${formatDate(day.date)} 상태`}
            >
              <div className={`w-full h-full rounded-[2px] ${DAY_COLOR[day.status]} ${day.status === 'nodata' ? '' : 'hover:opacity-70'} transition-opacity`} />
              <div className={open ? 'block' : 'hidden group-hover:block'}>
                <DayTooltip day={day} align={align} />
              </div>
            </button>
          )
        })}
      </div>

      <div className="flex items-center justify-between mt-1.5 text-[11px] text-slate-600">
        <span>{visibleDays}일 전</span>
        <span className="tabular-nums">
          {service.uptime != null ? `가동률 ${service.uptime.toFixed(2)}%` : '기록 없음'}
        </span>
        <span>오늘</span>
      </div>
    </div>
  )
}

// 서비스 여러 개가 같은 시간대에 함께 실패한 구간. 서비스별 막대에서는 각자의 장애처럼 보이므로 따로 모아 보여준다.
function CommonOutages({ outages }: { outages: StatusCommonOutage[] }) {
  if (!outages.length) return null
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/40 mb-6">
      <div className="px-4 sm:px-5 py-3 border-b border-slate-800">
        <h2 className="text-slate-400 text-xs font-medium uppercase tracking-wider">공통 장애</h2>
        <p className="text-slate-600 text-[11px] mt-1">여러 서비스가 같은 시간대에 함께 실패한 구간입니다. 개별 서비스보다 서버나 네트워크 쪽 문제일 가능성이 높습니다.</p>
      </div>
      {outages.map((o, i) => (
        <div key={i} className="px-4 sm:px-5 py-3 border-b border-slate-800 last:border-b-0 text-[13px]">
          <p className="text-slate-200">
            <span className="tabular-nums">{formatDate(o.date)} {o.start === o.end ? o.start : `${o.start}~${o.end}`}</span>
            <span className="text-amber-400"> {o.reason}</span>
          </p>
          <p className="text-slate-500 text-[11px] mt-0.5">서비스 {o.services}개 동시 · 실패 {o.count}회 · {o.names.join(', ')}</p>
        </div>
      ))}
    </div>
  )
}

export default function Status() {
  const [data, setData] = useState<StatusData | null>(null)
  const [error, setError] = useState('')
  const visibleDays = useVisibleDays()

  async function load() {
    try {
      const res = await getPublicStatus()
      setData(res.data)
      setError('')
    } catch {
      setError('상태 정보를 불러오지 못했습니다.')
    }
  }

  usePolling(load, 30000)

  const overall = OVERALL[data?.overall ?? 'unknown']
  const OverallIcon = overall.icon

  return (
    <div className="min-h-screen bg-slate-950">
      <header className="border-b border-slate-800 bg-slate-900/60">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Server size={17} className="text-indigo-400" />
            <span className="text-slate-100 font-semibold text-[15px]">Server Status</span>
          </div>
          <Link
            to="/login"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-slate-100 text-[13px] font-medium transition-colors"
          >
            <LogIn size={14} />
            로그인
          </Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
        <div className={`rounded-xl border ${overall.border} ${overall.bg} px-5 py-4 flex items-center gap-3 mb-6`}>
          <OverallIcon size={22} className={overall.color} />
          <div className="min-w-0">
            <p className={`font-semibold ${overall.color}`}>{overall.label}</p>
            {data && (
              <p className="text-slate-500 text-xs mt-0.5">
                마지막 확인 {new Date(data.updatedAt).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}
              </p>
            )}
          </div>
        </div>

        {error && (
          <div className="rounded-lg bg-red-500/10 border border-red-500/20 px-4 py-3 text-red-400 text-sm mb-6 flex items-center justify-between gap-3">
            <span>{error}</span>
            <button onClick={load} className="flex items-center gap-1.5 text-xs hover:text-red-300 transition-colors">
              <RefreshCw size={13} />
              다시 시도
            </button>
          </div>
        )}

        {data?.commonOutages && <CommonOutages outages={data.commonOutages.slice(0, 5)} />}

        <div className="rounded-xl border border-slate-800 bg-slate-900/40">
          <div className="px-4 sm:px-5 py-3 border-b border-slate-800">
            <h2 className="text-slate-400 text-xs font-medium uppercase tracking-wider">서비스</h2>
          </div>

          {!data ? (
            <div className="px-5 py-10 text-center text-slate-600 text-sm">불러오는 중...</div>
          ) : data.services.length === 0 ? (
            <div className="px-5 py-10 text-center text-slate-600 text-sm">등록된 서비스가 없습니다.</div>
          ) : (
            data.services.map(service => (
              <ServiceRow key={service.id} service={service} visibleDays={visibleDays} />
            ))
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-4 px-1 text-[11px] text-slate-600">
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-[2px] bg-emerald-500" /> 정상</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-[2px] bg-amber-500" /> 일부 지연</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-[2px] bg-red-500" /> 장애</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-[2px] bg-slate-800" /> 기록 없음</span>
        </div>

        <p className="text-center text-slate-700 text-xs mt-10">
          서비스 상태는 30초마다 자동으로 갱신됩니다
        </p>
      </main>
    </div>
  )
}
