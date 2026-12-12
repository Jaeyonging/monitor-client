import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Server, ArrowLeft } from 'lucide-react'
import { sendCode, verifyCode } from '../../api'
import { useAuthStore } from '../../store/authStore'

export default function Login() {
  const navigate = useNavigate()
  const setAuth = useAuthStore(s => s.setAuth)

  const [step, setStep] = useState<'email' | 'code'>('email')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function handleSendCode(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await sendCode(email)
      setSuccess('인증 코드를 이메일로 전송했습니다.')
      setStep('code')
    } catch (err: any) {
      setError(err.response?.data?.error || '코드 전송에 실패했습니다.')
    } finally {
      setLoading(false)
    }
  }

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await verifyCode(email, code)
      setAuth(res.data.token, res.data.email)
      navigate('/dashboard')
    } catch (err: any) {
      setError(err.response?.data?.error || '인증에 실패했습니다.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950">
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 w-full max-w-sm">
        <Link to="/" className="inline-flex items-center gap-1.5 text-slate-500 hover:text-slate-300 text-xs mb-4 transition-colors">
          <ArrowLeft size={13} />
          상태 페이지로
        </Link>
        <div className="flex items-center gap-2 mb-2">
          <Server size={22} className="text-indigo-400" />
          <h1 className="text-xl font-bold text-slate-100">Server Monitor</h1>
        </div>
        <p className="text-slate-400 text-sm mb-7">
          {step === 'email' ? '이메일로 인증 코드를 전송합니다.' : `${email}로 전송된 코드를 입력하세요.`}
        </p>

        {error && (
          <div className="mb-4 px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
            {error}
          </div>
        )}
        {success && step === 'code' && (
          <div className="mb-4 px-3 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm">
            {success}
          </div>
        )}

        {step === 'email' ? (
          <form onSubmit={handleSendCode} className="flex flex-col gap-3">
            <input
              type="email"
              placeholder="이메일 주소"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              autoFocus
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2.5 text-slate-100 placeholder-slate-500 text-sm outline-none focus:border-indigo-500 transition-colors"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors"
            >
              {loading ? '전송 중...' : '인증 코드 전송'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerify} className="flex flex-col gap-3">
            <input
              type="text"
              placeholder="6자리 인증 코드"
              value={code}
              onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              required
              autoFocus
              maxLength={6}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2.5 text-slate-100 placeholder-slate-500 text-sm outline-none focus:border-indigo-500 transition-colors text-center tracking-[0.5em] font-mono text-xl"
            />
            <button
              type="submit"
              disabled={loading || code.length < 6}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors"
            >
              {loading ? '확인 중...' : '로그인'}
            </button>
            <button
              type="button"
              onClick={() => { setStep('email'); setCode(''); setError(''); setSuccess('') }}
              className="text-slate-500 text-xs hover:text-slate-300 transition-colors"
            >
              다시 시도
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
