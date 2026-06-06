import { Lock } from 'lucide-react'

export default function GuestBlock({ message = '이 기능은 관리자만 사용할 수 있습니다.' }: { message?: string }) {
  return (
    <div className="flex items-center justify-center min-h-[60vh] p-6">
      <div className="text-center">
        <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center mx-auto mb-4">
          <Lock size={20} className="text-slate-500" />
        </div>
        <p className="text-slate-300 font-medium text-sm">게스트 접근 불가</p>
        <p className="text-slate-600 text-sm mt-1">{message}</p>
      </div>
    </div>
  )
}
