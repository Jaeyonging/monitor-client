import { useState, useEffect } from 'react'
import { ShieldCheck, ShieldAlert, ShieldX, RefreshCw, AlertTriangle } from 'lucide-react'
import { getSslCerts } from '../../api'
import type { SslCert } from '../../types'

function StatusBadge({ status, daysLeft }: { status?: string; daysLeft?: number }) {
  if (status === 'ok') return (
    <span className="flex items-center gap-1 text-emerald-400 text-xs font-medium">
      <ShieldCheck size={13} /> 정상 ({daysLeft}일)
    </span>
  )
  if (status === 'warning') return (
    <span className="flex items-center gap-1 text-amber-400 text-xs font-medium">
      <ShieldAlert size={13} /> 만료 임박 ({daysLeft}일)
    </span>
  )
  if (status === 'critical') return (
    <span className="flex items-center gap-1 text-red-400 text-xs font-medium">
      <ShieldX size={13} /> 위험 ({daysLeft}일)
    </span>
  )
  return <span className="text-slate-600 text-xs">오류</span>
}

export default function Ssl() {
  const [certs, setCerts] = useState<SslCert[]>([])
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    getSslCerts()
      .then(r => setCerts(r.data))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const warnings = certs.filter(c => c.status === 'warning' || c.status === 'critical')

  return (
    <div className="p-4 lg:p-6">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-xl font-semibold text-slate-100">SSL 인증서</h1>
        <button onClick={load} className="p-2 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded-lg transition-colors">
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {warnings.length > 0 && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 mb-5 flex items-start gap-3">
          <AlertTriangle size={16} className="text-amber-400 mt-0.5 shrink-0" />
          <div>
            <p className="text-amber-400 text-sm font-medium">만료 임박 도메인</p>
            <p className="text-amber-400/70 text-xs mt-1">{warnings.map(w => w.domain).join(', ')}</p>
          </div>
        </div>
      )}

      {loading && <div className="text-center py-20 text-slate-600">인증서 확인 중...</div>}

      {!loading && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[320px]">
            <thead>
              <tr className="border-b border-slate-800">
                <th className="text-left px-4 py-3 text-slate-500 text-xs font-medium">도메인</th>
                <th className="text-left px-4 py-3 text-slate-500 text-xs font-medium hidden sm:table-cell">발급 기관</th>
                <th className="text-left px-4 py-3 text-slate-500 text-xs font-medium hidden md:table-cell">유효 기간</th>
                <th className="text-right px-4 py-3 text-slate-500 text-xs font-medium">상태</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {certs.map((cert, i) => (
                <tr key={i} className="hover:bg-slate-800/30 transition-colors">
                  <td className="px-4 py-3">
                    <span className="text-slate-200 font-mono text-xs">{cert.domain}</span>
                  </td>
                  <td className="px-4 py-3 hidden sm:table-cell">
                    <span className="text-slate-500 text-xs">{cert.issuer || cert.error || '-'}</span>
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell">
                    {cert.validFrom && cert.validTo ? (
                      <span className="text-slate-500 text-xs font-mono">
                        {new Date(cert.validFrom).toLocaleDateString('ko-KR')} ~{' '}
                        {new Date(cert.validTo).toLocaleDateString('ko-KR')}
                      </span>
                    ) : <span className="text-slate-700 text-xs">-</span>}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {cert.error
                      ? <span className="text-slate-600 text-xs">{cert.error}</span>
                      : <StatusBadge status={cert.status} daysLeft={cert.daysLeft} />
                    }
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      )}
    </div>
  )
}
