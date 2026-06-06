import { useState, useEffect } from 'react'
import { Bell, Plus, Trash2, ToggleLeft, ToggleRight, RefreshCw, History, X } from 'lucide-react'
import {
  getAlertRules, createAlertRule, updateAlertRule, deleteAlertRule,
  toggleAlertRule, getAlertHistory, clearAlertHistory
} from '../../api'
import { useAuthStore } from '../../store/authStore'
import type { AlertRule, AlertHistory } from '../../types'

const METRICS = [
  { value: 'cpu', label: 'CPU 사용률 (%)' },
  { value: 'memory', label: '메모리 사용률 (%)' },
  { value: 'disk', label: '디스크 사용률 (%)' },
]

const OPERATORS = ['>', '>=', '<', '<=']

const METRIC_COLOR: Record<string, string> = {
  cpu: 'bg-blue-500/15 text-blue-400',
  memory: 'bg-purple-500/15 text-purple-400',
  disk: 'bg-amber-500/15 text-amber-400',
}

const emptyForm = { name: '', metric: 'cpu', operator: '>', threshold: 80, cooldown_minutes: 30, notify_email: '' }

function RuleModal({ rule, onSave, onClose }: { rule?: AlertRule | null; onSave: () => void; onClose: () => void }) {
  const [form, setForm] = useState(rule ? {
    name: rule.name, metric: rule.metric, operator: rule.operator,
    threshold: rule.threshold, cooldown_minutes: rule.cooldown_minutes,
    notify_email: rule.notify_email || ''
  } : emptyForm)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const submit = async () => {
    if (!form.name) return setError('이름을 입력하세요')
    setLoading(true)
    setError('')
    try {
      if (rule) await updateAlertRule(rule.id, { ...form, metric: form.metric as AlertRule['metric'], operator: form.operator as AlertRule['operator'], enabled: rule.enabled })
      else await createAlertRule({ ...form, metric: form.metric as AlertRule['metric'], operator: form.operator as AlertRule['operator'] })
      onSave()
    } catch (e: unknown) {
      setError((e as { response?: { data?: { error?: string } } }).response?.data?.error || '저장 오류')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-md my-auto">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
          <h3 className="text-slate-200 font-medium text-sm">{rule ? '알람 규칙 수정' : '알람 규칙 추가'}</h3>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-100"><X size={16} /></button>
        </div>
        <div className="p-4 space-y-3">
          <div>
            <label className="text-slate-500 text-xs mb-1 block">이름</label>
            <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500/50" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-slate-500 text-xs mb-1 block">메트릭</label>
              <select value={form.metric} onChange={e => setForm(f => ({ ...f, metric: e.target.value as AlertRule['metric'] }))}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none">
                {METRICS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
            </div>
            <div>
              <label className="text-slate-500 text-xs mb-1 block">조건</label>
              <div className="flex gap-2">
                <select value={form.operator} onChange={e => setForm(f => ({ ...f, operator: e.target.value as AlertRule['operator'] }))}
                  className="w-16 bg-slate-800 border border-slate-700 rounded-lg px-2 py-2 text-sm text-slate-200 focus:outline-none">
                  {OPERATORS.map(op => <option key={op} value={op}>{op}</option>)}
                </select>
                <input type="number" value={form.threshold} onChange={e => setForm(f => ({ ...f, threshold: parseFloat(e.target.value) }))}
                  className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none" />
              </div>
            </div>
          </div>
          <div>
            <label className="text-slate-500 text-xs mb-1 block">쿨다운 (분)</label>
            <input type="number" value={form.cooldown_minutes} onChange={e => setForm(f => ({ ...f, cooldown_minutes: parseInt(e.target.value) }))}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none" />
          </div>
          <div>
            <label className="text-slate-500 text-xs mb-1 block">알림 이메일 (선택)</label>
            <input type="email" value={form.notify_email} onChange={e => setForm(f => ({ ...f, notify_email: e.target.value }))}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none" />
          </div>
          {error && <p className="text-red-400 text-xs">{error}</p>}
        </div>
        <div className="flex justify-end gap-2 px-4 py-3 border-t border-slate-800">
          <button onClick={onClose} className="px-3 py-1.5 text-slate-400 hover:text-slate-100 text-sm transition-colors">취소</button>
          <button onClick={submit} disabled={loading}
            className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm transition-colors disabled:opacity-50">
            {loading ? '저장 중...' : '저장'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function Alerts() {
  const [rules, setRules] = useState<AlertRule[]>([])
  const [history, setHistory] = useState<AlertHistory[]>([])
  const [tab, setTab] = useState<'rules' | 'history'>('rules')
  const [showModal, setShowModal] = useState(false)
  const [editRule, setEditRule] = useState<AlertRule | null>(null)
  const [loading, setLoading] = useState(false)
  const isGuest = useAuthStore(s => s.isGuest)

  const loadRules = () => getAlertRules().then(r => setRules(r.data))
  const loadHistory = () => getAlertHistory().then(r => setHistory(r.data))

  useEffect(() => {
    setLoading(true)
    Promise.all([loadRules(), loadHistory()]).finally(() => setLoading(false))
  }, [])

  const handleToggle = async (id: number) => {
    const updated = await toggleAlertRule(id)
    setRules(prev => prev.map(r => r.id === id ? updated.data : r))
  }

  const handleDelete = async (id: number) => {
    if (!confirm('삭제할까요?')) return
    await deleteAlertRule(id)
    setRules(prev => prev.filter(r => r.id !== id))
  }

  const handleClearHistory = async () => {
    if (!confirm('히스토리를 모두 삭제할까요?')) return
    await clearAlertHistory()
    setHistory([])
  }

  const afterSave = () => {
    setShowModal(false)
    setEditRule(null)
    loadRules()
  }

  return (
    <div className="p-4 lg:p-6">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-xl font-semibold text-slate-100">알람</h1>
        <div className="flex items-center gap-2">
          <button onClick={() => { loadRules(); loadHistory() }}
            className="p-2 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded-lg transition-colors">
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
          {tab === 'rules' && !isGuest && (
            <button onClick={() => setShowModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm transition-colors">
              <Plus size={14} /> 규칙 추가
            </button>
          )}
        </div>
      </div>

      <div className="flex gap-1 mb-5">
        {(['rules', 'history'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${tab === t ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/30' : 'text-slate-500 hover:text-slate-200 hover:bg-slate-800'}`}>
            {t === 'rules' ? <span className="flex items-center gap-1.5"><Bell size={13} />규칙</span> : <span className="flex items-center gap-1.5"><History size={13} />히스토리</span>}
          </button>
        ))}
      </div>

      {tab === 'rules' && (
        <div className="space-y-3">
          {rules.length === 0 && <div className="text-center py-20 text-slate-600">등록된 알람 규칙이 없습니다.</div>}
          {rules.map(rule => (
            <div key={rule.id} className={`bg-slate-900 border rounded-xl p-4 ${rule.enabled ? 'border-slate-800' : 'border-slate-800/50 opacity-60'}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-2">
                    <span className="text-slate-100 font-medium text-sm">{rule.name}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-md ${METRIC_COLOR[rule.metric] || 'bg-slate-700 text-slate-400'}`}>
                      {rule.metric}
                    </span>
                    <span className="text-slate-400 text-xs font-mono bg-slate-800 px-2 py-0.5 rounded-md">
                      {rule.operator} {rule.threshold}%
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-600 flex-wrap">
                    <span>쿨다운 {rule.cooldown_minutes}분</span>
                    {rule.notify_email && <span>메일: {rule.notify_email}</span>}
                    {rule.last_triggered && <span>마지막: {new Date(rule.last_triggered).toLocaleString('ko-KR')}</span>}
                  </div>
                </div>
                {!isGuest && (
                  <div className="flex items-center gap-1 shrink-0">
                    <button onClick={() => handleToggle(rule.id)} className="p-1.5 text-slate-500 hover:text-slate-100 transition-colors">
                      {rule.enabled ? <ToggleRight size={18} className="text-indigo-400" /> : <ToggleLeft size={18} />}
                    </button>
                    <button onClick={() => { setEditRule(rule); setShowModal(true) }}
                      className="p-1.5 text-slate-500 hover:text-slate-100 transition-colors text-xs">수정</button>
                    <button onClick={() => handleDelete(rule.id)} className="p-1.5 text-slate-500 hover:text-red-400 transition-colors">
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'history' && (
        <>
          {!isGuest && (
            <div className="flex justify-end mb-3">
              <button onClick={handleClearHistory} className="text-xs text-slate-500 hover:text-red-400 transition-colors">전체 삭제</button>
            </div>
          )}
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
            {history.length === 0 && <p className="text-center py-12 text-slate-600 text-sm">히스토리가 없습니다.</p>}
            <div className="divide-y divide-slate-800/60">
              {history.map(h => (
                <div key={h.id} className="px-4 py-3 hover:bg-slate-800/30 transition-colors">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-slate-200 text-sm font-medium">{h.rule_name}</p>
                      <p className="text-slate-400 text-xs mt-0.5">{h.message}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-slate-600 text-xs">{new Date(h.triggered_at).toLocaleString('ko-KR')}</p>
                      {h.notified && <span className="text-emerald-400 text-xs">메일 발송됨</span>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {showModal && (
        <RuleModal
          rule={editRule}
          onSave={afterSave}
          onClose={() => { setShowModal(false); setEditRule(null) }}
        />
      )}
    </div>
  )
}
