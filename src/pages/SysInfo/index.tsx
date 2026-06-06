import { useState, useEffect } from 'react'
import { RefreshCw, Cpu, HardDrive, Globe, Thermometer, Server, MemoryStick, Network } from 'lucide-react'
import { getSysInfo } from '../../api'
import type { SysInfoData } from '../../types'

function fmt(bytes: number) {
  if (bytes >= 1e9) return (bytes / 1e9).toFixed(1) + ' GB'
  if (bytes >= 1e6) return (bytes / 1e6).toFixed(0) + ' MB'
  return (bytes / 1e3).toFixed(0) + ' KB'
}

function fmtUptime(sec: number) {
  const d = Math.floor(sec / 86400)
  const h = Math.floor((sec % 86400) / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const parts = []
  if (d) parts.push(`${d}일`)
  if (h) parts.push(`${h}시간`)
  parts.push(`${m}분`)
  return parts.join(' ')
}

function Card({ title, icon: Icon, children }: { title: string; icon: React.ElementType; children: React.ReactNode }) {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-800 flex items-center gap-2">
        <Icon size={15} className="text-slate-500" />
        <h2 className="text-slate-200 font-medium text-sm">{title}</h2>
      </div>
      <div className="p-4">{children}</div>
    </div>
  )
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2 border-b border-slate-800/50 last:border-0">
      <span className="text-slate-500 text-xs shrink-0">{label}</span>
      <span className="text-slate-200 text-xs text-right font-mono break-all">{value}</span>
    </div>
  )
}

export default function SysInfo() {
  const [data, setData] = useState<SysInfoData | null>(null)
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    getSysInfo()
      .then(r => setData(r.data))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  return (
    <div className="p-4 lg:p-6">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-xl font-semibold text-slate-100">시스템 정보</h1>
        <button onClick={load} className="p-2 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded-lg transition-colors">
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {loading && <div className="text-center py-20 text-slate-600">조회 중...</div>}

      {data && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card title="서버 / OS" icon={Server}>
            <Row label="호스트명" value={data.system.hostname} />
            <Row label="제조사" value={`${data.system.manufacturer} ${data.system.model}`} />
            <Row label="OS" value={`${data.os.distro} ${data.os.release}`} />
            <Row label="커널" value={data.os.kernel} />
            <Row label="아키텍처" value={data.os.arch} />
            <Row label="공인 IP" value={data.system.publicIP || '확인 중...'} />
            <Row label="업타임" value={fmtUptime(data.os.uptime)} />
            <Row label="부팅 시각" value={new Date(data.os.bootTime).toLocaleString('ko-KR')} />
          </Card>

          <Card title="CPU" icon={Cpu}>
            <Row label="모델" value={`${data.cpu.manufacturer} ${data.cpu.brand}`} />
            <Row label="기본 클럭" value={`${data.cpu.speed} GHz`} />
            <Row label="최대 클럭" value={`${data.cpu.speedMax} GHz`} />
            <Row label="코어 수" value={`${data.cpu.physicalCores}코어 / ${data.cpu.cores}스레드`} />
            <Row label="L1 캐시" value={data.cpu.cache.l1d ? fmt(data.cpu.cache.l1d * 2) : '-'} />
            <Row label="L2 캐시" value={data.cpu.cache.l2 ? fmt(data.cpu.cache.l2) : '-'} />
            <Row label="L3 캐시" value={data.cpu.cache.l3 ? fmt(data.cpu.cache.l3) : '-'} />
            {data.cpu.temperature !== null && (
              <Row label="온도" value={
                <span className={`flex items-center gap-1 justify-end ${data.cpu.temperature > 80 ? 'text-red-400' : data.cpu.temperature > 60 ? 'text-amber-400' : 'text-emerald-400'}`}>
                  <Thermometer size={12} />
                  {data.cpu.temperature}°C
                </span>
              } />
            )}
            {data.cpu.cores_temp.length > 0 && (
              <Row label="코어 온도" value={
                <div className="flex flex-wrap gap-1 justify-end">
                  {data.cpu.cores_temp.map((t, i) => (
                    <span key={i} className={`text-xs px-1.5 py-0.5 rounded ${t > 80 ? 'bg-red-500/20 text-red-400' : t > 60 ? 'bg-amber-500/20 text-amber-400' : 'bg-emerald-500/20 text-emerald-400'}`}>
                      {t}°C
                    </span>
                  ))}
                </div>
              } />
            )}
          </Card>

          <Card title="메모리" icon={MemoryStick}>
            <Row label="총 RAM" value={fmt(data.memory.total)} />
            <Row label="사용 중" value={`${fmt(data.memory.used)} (${Math.round(data.memory.used / data.memory.total * 100)}%)`} />
            <Row label="가용" value={fmt(data.memory.free)} />
            <Row label="스왑 전체" value={fmt(data.memory.swapTotal)} />
            <Row label="스왑 사용" value={fmt(data.memory.swapUsed)} />
            {data.memory.layout.length > 0 && (
              <div className="mt-3 pt-3 border-t border-slate-800/50">
                <p className="text-slate-600 text-xs mb-2">메모리 슬롯</p>
                {data.memory.layout.filter(m => m.size > 0).map((m, i) => (
                  <div key={i} className="text-xs text-slate-400 font-mono py-1">
                    {fmt(m.size)} {m.type} {m.clockSpeed ? `@ ${m.clockSpeed}MHz` : ''} {m.manufacturer}
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card title="디스크" icon={HardDrive}>
            {data.disk.filter(d => d.size > 0).map((d, i) => (
              <div key={i} className="mb-3 last:mb-0">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-slate-400 text-xs font-mono">{d.mount}</span>
                  <span className="text-slate-500 text-xs">{d.fs} · {d.type}</span>
                </div>
                <div className="h-1.5 bg-slate-800 rounded-full mb-1">
                  <div className={`h-full rounded-full ${d.use > 90 ? 'bg-red-500' : d.use > 70 ? 'bg-amber-500' : 'bg-indigo-500'}`}
                    style={{ width: `${d.use}%` }} />
                </div>
                <div className="flex justify-between text-xs text-slate-600">
                  <span>{fmt(d.used)} / {fmt(d.size)}</span>
                  <span>{d.use.toFixed(1)}%</span>
                </div>
              </div>
            ))}
          </Card>

          <Card title="네트워크 인터페이스" icon={Network}>
            {data.network.map((n, i) => (
              <div key={i} className="mb-3 last:mb-0 pb-3 last:pb-0 border-b border-slate-800/50 last:border-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-slate-200 text-xs font-medium font-mono">{n.iface}</span>
                  {n.virtual && <span className="text-slate-600 text-xs">virtual</span>}
                  {n.speed ? <span className="text-slate-600 text-xs">{n.speed}Mb</span> : null}
                </div>
                <div className="text-xs text-slate-400 font-mono space-y-0.5">
                  {n.ip4 && <div>IPv4: {n.ip4}</div>}
                  {n.ip6 && <div>IPv6: {n.ip6.slice(0, 30)}...</div>}
                  {n.mac && <div>MAC: {n.mac}</div>}
                </div>
              </div>
            ))}
          </Card>

          <Card title="공인 IP" icon={Globe}>
            <div className="text-center py-4">
              <p className="text-3xl font-mono font-bold text-slate-100">{data.system.publicIP || '-'}</p>
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}
