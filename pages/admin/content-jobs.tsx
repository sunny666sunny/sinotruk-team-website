import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import AdminLayout from '@/components/admin/AdminLayout'
import { RefreshCw, Sparkles, ListChecks, ClipboardCheck, ExternalLink } from 'lucide-react'

type Job = { id: string; status: string; sourceTitle?: string | null; errorStage?: string | null; errorMessage?: string | null; attempts: number; sourceUrl: string; updatedAt: string; news?: { slug?: string | null } | null; source?: { name?: string } | null }

const TABS: { key: string; label: string }[] = [
  { key: '', label: '全部' },
  { key: 'queued', label: '待处理' },
  { key: 'processing', label: '生成中' },
  { key: 'draft', label: '待审核' },
  { key: 'published', label: '已发布' },
  { key: 'failed', label: '失败' },
]

const BADGE: Record<string, string> = {
  queued: 'bg-canvas text-steel', processing: 'bg-amber-50 text-amber-700',
  draft: 'bg-signal-soft text-signal-dark', published: 'bg-emerald-50 text-emerald-700', failed: 'bg-red-50 text-red-700',
}

const TOKEN = () => localStorage.getItem('admin_token') || ''

export default function ContentJobsPage() {
  const router = useRouter()
  const [tab, setTab] = useState('')
  const [jobs, setJobs] = useState<Job[]>([])
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const load = () => {
    setLoading(true); setError('')
    const params = new URLSearchParams()
    if (tab) params.set('status', tab)
    fetch(`/api/admin/content-jobs?${params}`, { headers: { Authorization: `Bearer ${TOKEN()}` } })
      .then(async r => { const d = await r.json(); if (!r.ok) throw new Error(d.error || '加载失败'); setJobs(d.jobs || []); setCounts(d.counts || {}) })
      .catch(e => setError(e instanceof Error ? e.message : '加载失败'))
      .finally(() => setLoading(false))
  }
  useEffect(() => { load() }, [tab])

  const act = async (id: string, run: () => Promise<Response>) => {
    setBusy(true); setError('')
    try {
      const r = await run(); const d = await r.json()
      if (!r.ok) throw new Error(d.error || '操作失败')
    } catch (e) { setError(e instanceof Error ? e.message : '操作失败') }
    finally { setBusy(false); load() }
  }

  const generate = (job: Job) => act(job.id, () => fetch('/api/admin/ai/generate', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN()}` }, body: JSON.stringify({ jobId: job.id }) }))
  const retry = (job: Job) => act(job.id, () => fetch(`/api/admin/content-jobs/${job.id}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN()}` }, body: JSON.stringify({ action: 'retry' }) }))

  const actions = (job: Job) => {
    if (job.status === 'draft') return <button onClick={() => router.push(`/admin/content-jobs/${job.id}`)} className="flex items-center gap-1 rounded px-2.5 py-1 text-xs font-semibold text-panel bg-signal hover:bg-signal-dark"><ClipboardCheck size={13} />审核发布</button>
    if (job.status === 'published') return <button onClick={() => router.push(`/admin/content-jobs/${job.id}`)} className="flex items-center gap-1 rounded border border-line px-2.5 py-1 text-xs text-steel hover:bg-canvas"><ExternalLink size={13} />查看</button>
    if (job.status === 'queued') return <button onClick={() => generate(job)} disabled={busy} className="flex items-center gap-1 rounded px-2.5 py-1 text-xs font-semibold text-panel bg-signal hover:bg-signal-dark disabled:opacity-50"><Sparkles size={13} />生成草稿</button>
    if (job.status === 'failed') return <button onClick={() => retry(job)} disabled={busy} className="flex items-center gap-1 rounded px-2.5 py-1 text-xs font-semibold text-signal border border-signal hover:bg-signal/5 disabled:opacity-50"><RefreshCw size={13} />重试</button>
    return null
  }

  return (
    <AdminLayout title="内容审核工作台">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">内容审核工作台</h1>
          <p className="mt-1 text-sm text-steel">预览 AI 草稿、在线编辑并审批发布，失败任务可一键重试</p>
        </div>
      </div>

      {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      <div className="mb-4 flex flex-wrap gap-2">
        {TABS.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)} className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${tab === t.key ? 'bg-signal text-panel' : 'bg-panel text-steel shadow-sm hover:bg-canvas'}`}>
            {t.label}
            {!!counts[t.key] && <span className={`rounded-full px-2 py-0.5 text-xs ${tab === t.key ? 'bg-panel/25' : 'bg-canvas text-steel'}`}>{counts[t.key]}</span>}
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-md border border-line bg-panel">
        {loading ? (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <tbody>
                {[0,0,0,0,0].map((_, i) => (
                  <tr key={i} className="border-b animate-pulse">
                    <td className="px-4 py-4 space-y-2"><div className="h-4 w-2/3 rounded bg-canvas" /><div className="h-3 w-1/3 rounded bg-canvas" /></td>
                    <td className="px-4 py-4"><div className="h-5 w-16 rounded-full bg-canvas" /></td>
                    <td className="px-4 py-4"><div className="h-4 w-40 rounded bg-canvas" /></td>
                    <td className="px-4 py-4"><div className="h-4 w-24 rounded bg-canvas" /></td>
                    <td className="px-4 py-4"><div className="h-6 w-20 rounded bg-canvas" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : jobs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <ListChecks size={40} className="text-steel" />
            <p className="mt-3 font-medium text-ink">暂无内容任务</p>
            <p className="mt-1 text-sm text-steel">在「内容来源」配置 RSS 源后，任务将在此排队并生成草稿。</p>
          </div>
        ) : (
          <table className="min-w-full text-left text-sm">
            <thead className="bg-panel text-steel">
              <tr><th className="px-4 py-3">来源与标题</th><th className="px-4 py-3">状态</th><th className="px-4 py-3">失败信息</th><th className="px-4 py-3">更新时间</th><th className="px-4 py-3 text-right">操作</th></tr>
            </thead>
            <tbody className="divide-y">
              {jobs.map(j => (
                <tr key={j.id} className="hover:bg-canvas">
                  <td className="px-4 py-4">
                    <b>{j.sourceTitle || '未命名文章'}</b>
                    <p className="text-xs text-steel">{j.source?.name || '未知来源'}{j.news?.slug ? ` · /news/${j.news.slug}` : ''}</p>
                  </td>
                  <td className="px-4 py-4"><span className={`rounded-full px-2 py-0.5 text-xs font-medium ${BADGE[j.status] || 'bg-canvas text-ink'}`}>{({ queued: '待处理', processing: '生成中', draft: '待审核', published: '已发布', failed: '失败' } as Record<string, string>)[j.status] || j.status}</span></td>
                  <td className="max-w-[260px] truncate px-4 py-4 text-steel">{j.errorStage ? `${j.errorStage}: ${j.errorMessage || '未知错误'}` : '—'}</td>
                  <td className="px-4 py-4 text-steel">{new Date(j.updatedAt).toLocaleString('zh-CN')}<p className="text-xs">尝试 {j.attempts} 次</p></td>
                  <td className="px-4 py-4"><div className="flex justify-end">{actions(j)}</div></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </AdminLayout>
  )
}