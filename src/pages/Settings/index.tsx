import { useState, useEffect } from 'react'
import { Save, Settings as SettingsIcon } from 'lucide-react'
import { getSettings, saveSettings } from '../../api'
import { useAuthStore } from '../../store/authStore'
import GuestBlock from '../../component/GuestBlock'
import type { AppSettings } from '../../types'

function Field({ label, desc, children }: { label: string; desc?: string; children: React.ReactNode }) {
  return (
    <div className="py-4 border-b border-slate-800 last:border-0">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="min-w-0">
          <p className="text-slate-200 text-sm font-medium">{label}</p>
          {desc && <p className="text-slate-600 text-xs mt-0.5">{desc}</p>}
        </div>
        <div className="w-full sm:w-64">{children}</div>
      </div>
    </div>
  )
}

export default function Settings() {
  const [form, setForm] = useState<Partial<AppSettings>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const isGuest = useAuthStore(s => s.isGuest)
  if (isGuest) return <GuestBlock message="설정은 관리자만 변경할 수 있습니다." />

  useEffect(() => {
    getSettings()
      .then(r => setForm(r.data))
      .finally(() => setLoading(false))
  }, [])

  const handleSave = async () => {
    setSaving(true)
    setSaved(false)
    try {
      const res = await saveSettings(form)
      setForm(res.data)
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } finally {
      setSaving(false)
    }
  }

  const inp = (key: keyof AppSettings) => ({
    value: form[key] ?? '',
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm(f => ({ ...f, [key]: e.target.value })),
    className: 'w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500/50',
  })

  return (
    <div className="p-4 lg:p-6 max-w-2xl">
      <div className="flex items-center gap-2 mb-6">
        <SettingsIcon size={18} className="text-slate-400" />
        <h1 className="text-xl font-semibold text-slate-100">설정</h1>
      </div>

      {loading && <div className="text-center py-20 text-slate-600">불러오는 중...</div>}

      {!loading && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl">
          <div className="px-4 py-3 border-b border-slate-800">
            <h2 className="text-slate-300 text-sm font-medium">알림 설정</h2>
          </div>
          <div className="px-4">
            <Field label="알림 이메일" desc="알람 발생 시 이메일을 받을 주소">
              <input type="email" {...inp('alert_email')} />
            </Field>
            <Field label="알람 쿨다운 기본값 (분)" desc="동일 알람의 최소 재발송 간격 (기본: 30분)">
              <input type="number" {...inp('alert_cooldown_minutes')} />
            </Field>
          </div>

          <div className="px-4 py-3 border-t border-b border-slate-800 mt-2">
            <h2 className="text-slate-300 text-sm font-medium">메트릭 설정</h2>
          </div>
          <div className="px-4">
            <Field label="메트릭 보존 기간 (시간)" desc="수집된 CPU/메모리 히스토리 보존 기간 (기본: 24시간)">
              <input type="number" {...inp('metrics_retention_hours')} />
            </Field>
          </div>

          <div className="px-4 py-3 border-t border-b border-slate-800 mt-2">
            <h2 className="text-slate-300 text-sm font-medium">접근 제어</h2>
          </div>
          <div className="px-4">
            <Field label="허용 이메일" desc="로그인을 허용할 이메일 주소 (콤마로 구분)">
              <input {...inp('allowed_emails')} placeholder="a@b.com,c@d.com" />
            </Field>
          </div>

          {!isGuest && (
            <div className="px-4 pb-4 pt-4 flex items-center gap-3">
              <button onClick={handleSave} disabled={saving}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm transition-colors disabled:opacity-50">
                <Save size={14} />
                {saving ? '저장 중...' : '저장'}
              </button>
              {saved && <span className="text-emerald-400 text-sm">저장되었습니다.</span>}
            </div>
          )}
        </div>
      )}

      <div className="mt-4 bg-slate-900 border border-slate-800 rounded-xl p-4">
        <p className="text-slate-500 text-xs">SMTP 설정 (SMTP_HOST, SMTP_USER, SMTP_PASS), JWT_SECRET 등 민감한 설정은 서버의 <code className="bg-slate-800 px-1 py-0.5 rounded text-slate-400">.env</code> 파일에서 직접 변경하세요.</p>
      </div>
    </div>
  )
}
