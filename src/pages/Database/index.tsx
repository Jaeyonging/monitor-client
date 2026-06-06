import { useState, useEffect, useRef } from 'react'
import { Database as DbIcon, Play, Table, RefreshCw, ChevronDown, ChevronRight, Code2, AlertCircle } from 'lucide-react'
import { getDbStats, getDbTables, getDbSchema, runQuery } from '../../api'
import type { DbStats, DbTable, DbSchema, QueryResult } from '../../types'

function fmt(bytes: number) {
  if (bytes >= 1e9) return (bytes / 1e9).toFixed(1) + ' GB'
  if (bytes >= 1e6) return (bytes / 1e6).toFixed(0) + ' MB'
  if (bytes >= 1e3) return (bytes / 1e3).toFixed(0) + ' KB'
  return bytes + ' B'
}

function fmtUptime(sec: number) {
  const d = Math.floor(sec / 86400)
  const h = Math.floor((sec % 86400) / 3600)
  return d > 0 ? `${d}일 ${h}시간` : `${h}시간`
}

function StatCard({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
      <p className="text-slate-500 text-xs mb-1">{label}</p>
      <p className="text-slate-100 text-xl font-bold tabular-nums">{typeof value === 'number' ? value.toLocaleString() : value}</p>
      {sub && <p className="text-slate-600 text-xs mt-0.5">{sub}</p>}
    </div>
  )
}

function SchemaDrawer({ db, table, onClose }: { db: string; table: string; onClose: () => void }) {
  const [schema, setSchema] = useState<DbSchema | null>(null)
  const [showSql, setShowSql] = useState(false)

  useEffect(() => {
    getDbSchema(db, table).then(r => setSchema(r.data)).catch(() => {})
  }, [db, table])

  return (
    <div className="fixed inset-y-0 right-0 w-full max-w-2xl bg-slate-900 border-l border-slate-800 z-40 flex flex-col shadow-2xl">
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
        <div>
          <p className="text-slate-200 font-medium text-sm font-mono">{db}.{table}</p>
          <p className="text-slate-600 text-xs">스키마</p>
        </div>
        <button onClick={onClose} className="text-slate-500 hover:text-slate-100 px-2 py-1 text-xs">닫기</button>
      </div>
      {!schema && <div className="flex-1 flex items-center justify-center text-slate-600">로딩 중...</div>}
      {schema && (
        <div className="flex-1 overflow-auto p-4">
          <table className="w-full text-xs mb-4">
            <thead>
              <tr className="border-b border-slate-800">
                <th className="text-left py-2 text-slate-500 font-medium">Field</th>
                <th className="text-left py-2 text-slate-500 font-medium">Type</th>
                <th className="text-left py-2 text-slate-500 font-medium hidden sm:table-cell">Null</th>
                <th className="text-left py-2 text-slate-500 font-medium hidden sm:table-cell">Key</th>
                <th className="text-left py-2 text-slate-500 font-medium hidden md:table-cell">Default</th>
                <th className="text-left py-2 text-slate-500 font-medium hidden md:table-cell">Extra</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {schema.columns.map((col, i) => (
                <tr key={i} className="hover:bg-slate-800/30">
                  <td className="py-2 font-mono text-slate-200">{col.Field}</td>
                  <td className="py-2 font-mono text-blue-400">{col.Type}</td>
                  <td className="py-2 text-slate-500 hidden sm:table-cell">{col.Null}</td>
                  <td className="py-2 hidden sm:table-cell">
                    {col.Key === 'PRI' && <span className="text-amber-400">PRI</span>}
                    {col.Key === 'MUL' && <span className="text-indigo-400">MUL</span>}
                    {col.Key === 'UNI' && <span className="text-emerald-400">UNI</span>}
                  </td>
                  <td className="py-2 text-slate-500 font-mono hidden md:table-cell">{col.Default ?? 'NULL'}</td>
                  <td className="py-2 text-slate-500 hidden md:table-cell">{col.Extra}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <button onClick={() => setShowSql(!showSql)}
            className="flex items-center gap-1.5 text-slate-500 hover:text-slate-200 text-xs mb-2 transition-colors">
            {showSql ? <ChevronDown size={12} /> : <ChevronRight size={12} />} CREATE SQL
          </button>
          {showSql && (
            <pre className="bg-slate-950 rounded-lg p-3 text-xs text-slate-300 font-mono overflow-auto whitespace-pre-wrap">{schema.createSql}</pre>
          )}
        </div>
      )}
    </div>
  )
}

const QUERY_EXAMPLES = [
  'SELECT * FROM metrics_history ORDER BY recorded_at DESC LIMIT 10',
  'SHOW TABLES',
  'SELECT table_schema, ROUND(SUM(data_length+index_length)/1024/1024,2) AS mb FROM information_schema.tables GROUP BY table_schema',
  'SHOW PROCESSLIST',
  'SHOW GLOBAL STATUS LIKE "Threads%"',
]

export default function Database() {
  const [tab, setTab] = useState<'stats' | 'tables' | 'query'>('stats')
  const [stats, setStats] = useState<DbStats | null>(null)
  const [tables, setTables] = useState<DbTable[]>([])
  const [loading, setLoading] = useState(false)
  const [sql, setSql] = useState('SELECT * FROM metrics_history ORDER BY recorded_at DESC LIMIT 20')
  const [readonly, setReadonly] = useState(true)
  const [queryResult, setQueryResult] = useState<QueryResult | null>(null)
  const [queryLoading, setQueryLoading] = useState(false)
  const [queryError, setQueryError] = useState('')
  const [schemaTarget, setSchemaTarget] = useState<{ db: string; table: string } | null>(null)
  const [tableFilter, setTableFilter] = useState('')
  const [expandedDbs, setExpandedDbs] = useState<Set<string>>(new Set())
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    setLoading(true)
    Promise.all([
      getDbStats().then(r => setStats(r.data)),
      getDbTables().then(r => setTables(r.data)),
    ]).finally(() => setLoading(false))
  }, [])

  const execQuery = async () => {
    if (!sql.trim()) return
    setQueryLoading(true)
    setQueryError('')
    setQueryResult(null)
    try {
      const res = await runQuery(sql.trim(), readonly)
      setQueryResult(res.data)
    } catch (e: unknown) {
      setQueryError((e as { response?: { data?: { error?: string } } }).response?.data?.error || '쿼리 오류')
    } finally {
      setQueryLoading(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault()
      execQuery()
    }
  }

  const dbGroups = tables.reduce<Record<string, DbTable[]>>((acc, t) => {
    if (!acc[t.db]) acc[t.db] = []
    acc[t.db].push(t)
    return acc
  }, {})

  const toggleDb = (db: string) => setExpandedDbs(prev => {
    const s = new Set(prev)
    s.has(db) ? s.delete(db) : s.add(db)
    return s
  })

  return (
    <div className="p-4 lg:p-6">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <DbIcon size={18} className="text-slate-400" />
          <h1 className="text-xl font-semibold text-slate-100">데이터베이스</h1>
        </div>
        <button onClick={() => { setLoading(true); Promise.all([getDbStats().then(r=>setStats(r.data)), getDbTables().then(r=>setTables(r.data))]).finally(()=>setLoading(false)) }}
          className="p-2 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded-lg transition-colors">
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      <div className="flex gap-1 mb-5">
        {([['stats','통계'], ['tables','테이블'], ['query','쿼리']] as const).map(([t, label]) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${tab === t ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/30' : 'text-slate-500 hover:text-slate-200 hover:bg-slate-800'}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'stats' && stats && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
            <StatCard label="버전" value={stats.version} />
            <StatCard label="업타임" value={fmtUptime(stats.uptime)} />
            <StatCard label="현재 연결" value={stats.connections.current} sub={`최대 ${stats.connections.max}`} />
            <StatCard label="총 쿼리" value={stats.queries.total.toLocaleString()} />
            <StatCard label="슬로우 쿼리" value={stats.queries.slow} sub={`기준: ${stats.queries.longQueryTime}초`} />
            <StatCard label="버퍼 히트율" value={stats.innodb.bufferHitRate + '%'} sub={`풀: ${fmt(stats.innodb.bufferPoolSize)}`} />
            <StatCard label="수신" value={fmt(stats.traffic.bytesReceived)} />
            <StatCard label="송신" value={fmt(stats.traffic.bytesSent)} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
            <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
                <h2 className="text-slate-200 font-medium text-sm">쿼리 분포</h2>
              </div>
              <div className="p-4 space-y-2">
                {[['SELECT', stats.queries.select], ['INSERT', stats.queries.insert], ['UPDATE', stats.queries.update], ['DELETE', stats.queries.delete]].map(([name, val]) => (
                  <div key={name} className="flex items-center gap-3">
                    <span className="text-slate-500 text-xs w-14">{name}</span>
                    <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-indigo-500/60 rounded-full"
                        style={{ width: `${stats.queries.total > 0 ? Math.min(100, ((val as number) / stats.queries.total) * 100) : 0}%` }} />
                    </div>
                    <span className="text-slate-400 text-xs tabular-nums w-16 text-right">{(val as number).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-800">
                <h2 className="text-slate-200 font-medium text-sm">데이터베이스 목록</h2>
              </div>
              <div className="divide-y divide-slate-800/60">
                {stats.databases.map((db, i) => (
                  <div key={i} className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-800/30">
                    <DbIcon size={13} className="text-slate-500 shrink-0" />
                    <span className="text-slate-300 font-mono text-xs flex-1">{db.db}</span>
                    <span className="text-slate-500 text-xs">{db.table_count}개 테이블</span>
                    <span className="text-slate-400 text-xs font-mono tabular-nums">{db.size_mb}MB</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {stats.processlist.length > 0 && (
            <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-800">
                <h2 className="text-slate-200 font-medium text-sm">프로세스 목록</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs min-w-[360px]">
                  <thead>
                    <tr className="border-b border-slate-800">
                      <th className="text-left px-3 py-2 text-slate-500 font-medium whitespace-nowrap hidden sm:table-cell">ID</th>
                      <th className="text-left px-3 py-2 text-slate-500 font-medium whitespace-nowrap">User</th>
                      <th className="text-left px-3 py-2 text-slate-500 font-medium whitespace-nowrap hidden md:table-cell">DB</th>
                      <th className="text-left px-3 py-2 text-slate-500 font-medium whitespace-nowrap">Command</th>
                      <th className="text-left px-3 py-2 text-slate-500 font-medium whitespace-nowrap hidden sm:table-cell">Time</th>
                      <th className="text-left px-3 py-2 text-slate-500 font-medium whitespace-nowrap hidden lg:table-cell">State</th>
                      <th className="text-left px-3 py-2 text-slate-500 font-medium whitespace-nowrap hidden lg:table-cell">Query</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {stats.processlist.map(p => (
                      <tr key={p.id} className="hover:bg-slate-800/30">
                        <td className="px-3 py-2 text-slate-500 font-mono hidden sm:table-cell">{p.id}</td>
                        <td className="px-3 py-2 text-slate-300">{p.user}</td>
                        <td className="px-3 py-2 text-slate-400 font-mono hidden md:table-cell">{p.db || '-'}</td>
                        <td className="px-3 py-2 text-slate-400">{p.command}</td>
                        <td className="px-3 py-2 text-slate-400 tabular-nums hidden sm:table-cell">{p.time}s</td>
                        <td className="px-3 py-2 text-slate-500 max-w-xs truncate hidden lg:table-cell">{p.state || '-'}</td>
                        <td className="px-3 py-2 text-slate-500 font-mono max-w-xs truncate hidden lg:table-cell">{p.info || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {tab === 'tables' && (
        <div className="flex flex-col md:flex-row gap-4">
          <div className="w-full md:w-56 md:shrink-0">
            <input value={tableFilter} onChange={e => setTableFilter(e.target.value)}
              placeholder="테이블 검색..."
              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500/50 mb-3" />
            <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
              {Object.entries(dbGroups).map(([db, dbTables]) => {
                const filtered = dbTables.filter(t => !tableFilter || t.name.includes(tableFilter) || db.includes(tableFilter))
                if (filtered.length === 0) return null
                const expanded = expandedDbs.has(db)
                return (
                  <div key={db}>
                    <button onClick={() => toggleDb(db)}
                      className="w-full flex items-center gap-2 px-3 py-2.5 hover:bg-slate-800/50 border-b border-slate-800/60 text-left">
                      {expanded ? <ChevronDown size={12} className="text-slate-500" /> : <ChevronRight size={12} className="text-slate-500" />}
                      <DbIcon size={12} className="text-indigo-400" />
                      <span className="text-slate-300 text-xs font-medium flex-1 truncate">{db}</span>
                      <span className="text-slate-700 text-xs">{dbTables.length}</span>
                    </button>
                    {expanded && filtered.map(t => (
                      <button key={t.name} onClick={() => setSchemaTarget({ db, table: t.name })}
                        className={`w-full flex items-center gap-2 px-4 py-2 hover:bg-slate-800/50 text-left border-b border-slate-800/40 ${schemaTarget?.table === t.name && schemaTarget?.db === db ? 'bg-indigo-500/10' : ''}`}>
                        <Table size={11} className="text-slate-600 shrink-0" />
                        <span className="text-slate-400 text-xs font-mono truncate flex-1">{t.name}</span>
                        <span className="text-slate-700 text-xs tabular-nums">{(t.row_count || 0).toLocaleString()}</span>
                      </button>
                    ))}
                  </div>
                )
              })}
            </div>
          </div>

          <div className="flex-1 min-w-0">
            {!schemaTarget && (
              <div className="h-32 md:h-64 flex items-center justify-center text-slate-600 text-sm">
                테이블을 선택하세요
              </div>
            )}
            {schemaTarget && (
              <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-800 flex items-center gap-2 flex-wrap">
                  <Table size={14} className="text-slate-500 shrink-0" />
                  <span className="text-slate-200 font-mono text-sm font-medium min-w-0 truncate">{schemaTarget.db}.{schemaTarget.table}</span>
                  <button onClick={() => { setSql(`SELECT * FROM \`${schemaTarget.db}\`.\`${schemaTarget.table}\` LIMIT 100`); setTab('query') }}
                    className="ml-auto text-xs text-indigo-400 hover:text-indigo-300 transition-colors shrink-0">쿼리 열기</button>
                </div>
                <InlineSchema db={schemaTarget.db} table={schemaTarget.table} />
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'query' && (
        <div>
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden mb-4">
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <Code2 size={14} className="text-slate-500" />
                <span className="text-slate-400 text-xs">SQL 쿼리 (Ctrl+Enter 실행)</span>
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-500 cursor-pointer select-none">
                <input type="checkbox" checked={readonly} onChange={e => setReadonly(e.target.checked)}
                  className="accent-indigo-500" />
                읽기 전용
              </label>
            </div>
            <textarea
              ref={textareaRef}
              value={sql}
              onChange={e => setSql(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={5}
              className="w-full bg-transparent px-4 py-3 text-sm text-slate-200 font-mono focus:outline-none resize-none"
              spellCheck={false}
            />
            <div className="flex items-center gap-2 px-4 py-2.5 border-t border-slate-800">
              <button onClick={execQuery} disabled={queryLoading}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs transition-colors disabled:opacity-50">
                <Play size={12} /> {queryLoading ? '실행 중...' : '실행'}
              </button>
              <div className="flex gap-1.5 flex-wrap">
                {QUERY_EXAMPLES.map((q, i) => (
                  <button key={i} onClick={() => setSql(q)}
                    className="px-2 py-1 text-xs text-slate-500 hover:text-slate-200 hover:bg-slate-800 rounded transition-colors truncate max-w-xs">
                    {q.split(' ').slice(0,3).join(' ')}...
                  </button>
                ))}
              </div>
            </div>
          </div>

          {queryError && (
            <div className="flex items-start gap-2 bg-red-500/10 border border-red-500/30 rounded-xl p-3 mb-4">
              <AlertCircle size={14} className="text-red-400 mt-0.5 shrink-0" />
              <p className="text-red-400 text-xs font-mono">{queryError}</p>
            </div>
          )}

          {queryResult && (
            <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
              <div className="px-4 py-2.5 border-b border-slate-800 flex items-center gap-3 text-xs text-slate-500">
                <span>{queryResult.count.toLocaleString()}행</span>
                {queryResult.truncated && <span className="text-amber-400">처음 1000행만 표시</span>}
                {queryResult.affectedRows !== undefined && <span>영향받은 행: {queryResult.affectedRows}</span>}
                <span className="ml-auto">{queryResult.elapsed}ms</span>
              </div>
              {queryResult.message && <p className="px-4 py-3 text-sm text-emerald-400">{queryResult.message}</p>}
              {queryResult.fields.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-slate-800">
                        {queryResult.fields.map(f => (
                          <th key={f.name} className="text-left px-3 py-2 text-slate-500 font-medium whitespace-nowrap">{f.name}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/50">
                      {queryResult.rows.map((row, ri) => (
                        <tr key={ri} className="hover:bg-slate-800/30">
                          {queryResult.fields.map(f => (
                            <td key={f.name} className="px-3 py-2 font-mono text-slate-300 max-w-xs">
                              <span className="block truncate" title={String(row[f.name] ?? '')}>
                                {row[f.name] === null ? <span className="text-slate-700">NULL</span> : String(row[f.name])}
                              </span>
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}

    </div>
  )
}

function InlineSchema({ db, table }: { db: string; table: string }) {
  const [schema, setSchema] = useState<DbSchema | null>(null)
  const [showSql, setShowSql] = useState(false)

  useEffect(() => {
    getDbSchema(db, table).then(r => setSchema(r.data)).catch(() => {})
  }, [db, table])

  if (!schema) return <div className="p-4 text-slate-600 text-xs">로딩 중...</div>

  return (
    <div className="p-4">
      <div className="overflow-x-auto">
        <table className="w-full text-xs mb-4">
          <thead>
            <tr className="border-b border-slate-800">
              {['Field','Type','Null','Key','Default','Extra'].map(h => (
                <th key={h} className="text-left py-2 pr-4 text-slate-500 font-medium">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {schema.columns.map((col, i) => (
              <tr key={i} className="hover:bg-slate-800/30">
                <td className="py-2 pr-4 font-mono text-slate-200">{col.Field}</td>
                <td className="py-2 pr-4 font-mono text-blue-400">{col.Type}</td>
                <td className="py-2 pr-4 text-slate-500">{col.Null}</td>
                <td className="py-2 pr-4">
                  {col.Key === 'PRI' && <span className="text-amber-400 font-mono">PRI</span>}
                  {col.Key === 'MUL' && <span className="text-indigo-400 font-mono">MUL</span>}
                  {col.Key === 'UNI' && <span className="text-emerald-400 font-mono">UNI</span>}
                </td>
                <td className="py-2 pr-4 text-slate-500 font-mono">{col.Default ?? 'NULL'}</td>
                <td className="py-2 text-slate-500">{col.Extra}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button onClick={() => setShowSql(!showSql)}
        className="flex items-center gap-1.5 text-slate-500 hover:text-slate-200 text-xs mb-2 transition-colors">
        {showSql ? <ChevronDown size={12} /> : <ChevronRight size={12} />} CREATE SQL 보기
      </button>
      {showSql && (
        <pre className="bg-slate-950 rounded-lg p-3 text-xs text-slate-300 font-mono overflow-auto whitespace-pre-wrap">{schema.createSql}</pre>
      )}
    </div>
  )
}
