import { FormEvent, useState } from 'react'
import { useRouter } from 'next/router'
import { LockKeyhole, LogIn, Truck } from 'lucide-react'

export default function AdminLogin() {
  const router = useRouter()
  const [username, setUsername] = useState('admin')
  const [password, setPassword] = useState('admin123')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setLoading(true)
    setError('')
    try {
      const response = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      })
      const data = await response.json()
      if (!response.ok) {
        setError(data.error || '登录失败')
        return
      }
      localStorage.setItem('admin_token', data.token)
      router.replace('/admin')
    } catch {
      setError('网络错误，请稍后重试')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-canvas px-4 text-ink">
      {/* 青调纸色上的柔和主色光晕 */}
      <div className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-[radial-gradient(circle_at_center,rgba(23,108,107,0.12),transparent_65%)]" />
      <div className="pointer-events-none absolute -bottom-32 -right-24 h-96 w-96 rounded-full bg-[radial-gradient(circle_at_center,rgba(23,108,107,0.08),transparent_65%)]" />
      {/* 登录卡片 */}
      <div className="relative w-full max-w-md rounded-2xl border border-line bg-panel p-8 shadow-[0_20px_50px_-30px_rgba(19,61,74,0.35)] md:p-10">
        <div className="mb-8 flex flex-col items-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-signal text-white shadow-[0_8px_20px_-10px_rgba(23,108,107,0.55)]">
            <Truck size={28} />
          </div>
          <h1 className="text-2xl font-bold tracking-wide">SINOTRUK 后台管理</h1>
          <p className="mt-2 text-sm text-steel">登录后管理网站内容</p>
        </div>
        <form onSubmit={submit} className="space-y-5">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-ink">用户名</span>
            <input value={username} onChange={(event) => setUsername(event.target.value)} className="w-full rounded-xl border border-line px-4 py-3 outline-none transition focus:border-signal focus:ring-2 focus:ring-signal/30" autoComplete="username" required />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-ink">密码</span>
            <span className="relative block">
              <LockKeyhole size={17} className="absolute left-3 top-3.5 text-steel" />
              <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-xl border border-line py-3 pl-10 pr-4 outline-none transition focus:border-signal focus:ring-2 focus:ring-signal/30" autoComplete="current-password" required />
            </span>
          </label>
          {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-signal py-3 font-medium text-white transition hover:bg-signal-dark disabled:opacity-60">
            <LogIn size={18} />
            {loading ? '登录中...' : '登录后台'}
          </button>
        </form>
      </div>
    </main>
  )
}