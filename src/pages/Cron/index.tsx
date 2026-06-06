import { useState, useEffect } from 'react'
import { RefreshCw, Clock, Calendar } from 'lucide-react'
import { getCronJobs } from '../../api'
import { useAuthStore } from '../../store/authStore'
import GuestBlock from '../../component/GuestBlock'
import type { CronJob } from '../../types'

const SCHEDULE_LABELS: Record<string, string> = {
  '@reboot': '부팅 시',
  '@hourly': '매 시간',
  '@daily': '매일',
  '@weekly': '매주',
  '@monthly': '매월',
  '@yearly': '매년',
  '@annually': '매년',
}

function ScheduleTag({ schedule }: { schedule: string }) {
  const label = SCHEDULE_LABELS[schedule]
  if (label) {
    return <span className="px-2 py-0.5 text-xs rounded-md bg-indigo-500/15 text-indigo-400 font-medium">{label}</span>
  }
  return <span className="px-2 py-0.5 text-xs rounded-md bg-slate-800 text-slate-400 font-mono">{schedule}</span>
}

export default function Cron() {
  const isGuest = useAuthStore(s => s.isGuest)
  const [jobs, setJobs] = useState<CronJob[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('')

  const load = () => {
    setLoading(true)
    getCronJobs()
      .then(r => setJobs(r.data))
      .finally(() => setLoading(false))
  }

  useEffect(() => { if (!isGuest) load() }, [isGuest])

  if (isGuest) return <GuestBlock message="크론 작업은 관리자만 볼 수 있습니다." />

  const filtered = jobs.filter(j =>
    !filter ||
    j.command.toLowerCase().includes(filter.toLowerCase()) ||
    j.source.toLowerCase().includes(filter.toLowerCase()) ||
    j.schedule.toLowerCase().includes(filter.toLowerCase())
  )

  const bySource = filtered.reduce<Record<string, CronJob[]>>((acc, job) => {
    const key = job.source
    if (!acc[key]) acc[key] = []
    acc[key].push(job)
    return acc
  }, {})

  return (
    <div className="p-4 lg:p-6">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-semibold text-slate-100">크론 작업</h1>
          <span className="text-slate-600 text-sm">({jobs.length}개)</span>
        </div>
        <button onClick={load} className="p-2 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded-lg transition-colors">
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      <input
        type="text"
        value={filter}
        onChange={e => setFilter(e.target.value)}
        placeholder="검색..."
        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500/50 mb-5"
      />

      {loading && <div className="text-center py-20 text-slate-600">조회 중...</div>}

      {!loading && Object.entries(bySource).map(([source, sourceJobs]) => (
        <div key={source} className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden mb-4">
          <div className="px-4 py-3 border-b border-slate-800 flex items-center gap-2">
            <Calendar size={13} className="text-slate-500" />
            <span className="text-slate-400 font-mono text-xs">{source}</span>
            <span className="text-slate-700 text-xs ml-auto">{sourceJobs.length}개</span>
          </div>
          <div className="divide-y divide-slate-800/60">
            {sourceJobs.map((job, i) => (
              <div key={i} className="px-4 py-3 hover:bg-slate-800/30 transition-colors">
                <div className="flex items-start gap-3 flex-wrap">
                  <div className="shrink-0 flex items-center gap-1.5 mt-0.5">
                    <Clock size={12} className="text-slate-600" />
                    <ScheduleTag schedule={job.schedule} />
                    {job.user && <span className="text-slate-600 text-xs">({job.user})</span>}
                  </div>
                  <span className="text-slate-300 font-mono text-xs break-all flex-1">{job.command}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      {!loading && filtered.length === 0 && (
        <div className="text-center py-20 text-slate-600">크론 작업이 없습니다.</div>
      )}
    </div>
  )
}
