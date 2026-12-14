import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import AdminLayout from '@/components/admin/AdminLayout'
import { ArrowLeft, Send, RefreshCw, CheckCircle2 } from 'lucide-react'

type Article = { title: string; slug: string; excerpt: string; body: string; seoTitle: string; seoDescription: string; keywords: string[]; relatedProductIds: string[]; sourceUrl: string; sourceTitle: string; sourceDate?: string }
type Job = { id: string; status: string; sourceTitle?: string | null; sourceUrl: string; attempts: number; updatedAt: string; news?: { slug?: string | null; isPublished?: boolean } | null; source?: { name?: string } | null }

const BADGE: Record<string, string> = {
  queued: 'bg-canvas text-steel', processing: 'bg-amber-50 text-amber-700',
  draft: 'bg-signal-soft text-signal-dark', published: 'bg-emerald-50 text-emerald-700', failed: 'bg-red-50 text-red-700',
}
const LABEL: Record<string, string> = { queued: '待处理', processing: '生成中', draft: '待审核', published: '已发布', failed: '失败' }

const TOKEN = () => localStorage.getItem('admin_token') || ''

export default function ContentJobDetail() {
  const router = useRouter()
  const id = String(router.query.id || '')
  const [job, setJob] = useState<Job | null>(null)
  const [form, setForm] = useState<Article | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const load = () => fetch(`/api/admin/content-jobs/${id}`, { headers: { Authorization: `Bearer ${TOKEN()}` } })
    .then(async r => { const d = await r.json(); if (!r.ok) throw new Error(d.error || '加载失败'); setJob(d.job); setForm(d.article) })
    .catch(e => setError(e instanceof Error ? e.message : '加载失败'))

  useEffect(() => { if (id) load() }, [id])

  const publish = () => {
    if (!form || !form.slug || !form.title) { setError('请输入标题与 Slug'); return }
    setBusy(true); setError('')
    fetch(`/api/admin/content-jobs/${id}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN()}` }, body: JSON.stringify({ action: 'publish', article: form }) })
      .then(async r => { const d = await r.json(); if (!r.ok) throw new Error(d.error || '发布失败'); setJob(job ? { ...job, status: 'published' } : job) })
      .catch(e => setError(e instanceof Error ? e.message : '发布失败'))
      .finally(() => setBusy(false))
  }

  const retry = () => {
    setBusy(true); setError('')
    fetch(`/api/admin/content-jobs/${id}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN()}` }, body: JSON.stringify({ action: 'retry' }) })
      .then(async r => { const d = await r.json(); if (!r.ok) throw new Error(d.error || '重试失败'); load() })
      .catch(e => setError(e instanceof Error ? e.message : '重试失败'))
      .finally(() => setBusy(false))
  }

  const field = (key: keyof Article) => ({
    value: form ? (Array.isArray(form[key]) ? (form[key] as string[]).join('\n') : String(form[key] || '')) : '',
    onChange: (v: string) => setForm(form ? { ...form, [key]: key === 'keywords' || key === 'relatedProductIds' ? v.split('\n').map(s => s.trim()).filter(Boolean) : v } : form),
  })

  const input = (key: keyof Article, label: string, rows = 1, opts: { hint?: string; mono?: boolean } = {}) => (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-ink">{label}</label>
      {rows > 1
        ? <textarea value={field(key).value} onChange={e => field(key).onChange(e.target.value)} rows={rows} className={`w-full rounded-lg border border-line px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-signal ${opts.mono ? 'font-mono' : ''}`} />
        : <input value={field(key).value} onChange={e => field(key).onChange(e.target.value)} className={`w-full rounded-lg border border-line px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-signal ${opts.mono ? 'font-mono' : ''}`} />}
      {opts.hint && <p className="mt-1 text-xs text-steel">{opts.hint}</p>}
    </div>
  )

  if (!id) return <AdminLayout title="任务详情"><div /></AdminLayout>
  const editable = job?.status === 'draft'

  return (
    <AdminLayout title="任务审核">
      <button onClick={() => router.push('/admin/content-jobs')} className="mb-4 flex items-center gap-2 text-steel hover:text-ink"><ArrowLeft size={18} />返回工作台</button>
      {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {!form ? (
        <div className="flex items-center justify-center py-24"><div className="h-8 w-8 animate-spin rounded-full border-b-2 border-signal" /></div>
      ) : (
        <div className="max-w-4xl space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 rounded-md border border-line bg-panel p-5">
            <div>
              <p className="text-sm text-steel">来源文章</p>
              <a href={form.sourceUrl} target="_blank" rel="noreferrer" className="mt-1 line-clamp-2 text-sm font-medium text-signal hover:underline">{form.sourceTitle || form.sourceUrl}</a>
              <p className="mt-1 text-xs text-steel">{job?.source?.name || '未知来源'}{form.sourceDate ? ` · ${form.sourceDate}` : ''} · 尝试 {job?.attempts} 次</p>
            </div>
            <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${BADGE[job?.status || ''] || 'bg-canvas'}`}>{LABEL[job?.status || ''] || job?.status}</span>
          </div>

          <div className="rounded-md border border-line bg-panel p-6">
            <h2 className="mb-4 text-lg font-semibold">草稿内容</h2>
            <div className="grid grid-cols-1 gap-x-6 gap-y-4 md:grid-cols-2">
              {input('title', '标题（英文）*')}
              {input('slug', 'Slug *', 1, { mono: true, hint: 'URL 标识，如 howo-6x4-guide' })}
              <div className="md:col-span-2">{input('excerpt', '摘要 *', 3)}</div>
              <div className="md:col-span-2">{input('body', '正文（英文）*', 14)}</div>
              {input('seoTitle', 'SEO Title')}
              {input('seoDescription', 'SEO Description', 2)}
              <div>{input('keywords', '关键词（每行一个）', 3)}</div>
              <div>{input('relatedProductIds', '关联产品内链（每行一个，如 /products/heavy-truck）', 3, { mono: true })}</div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pb-6">
            {job?.status === 'published' && form.slug && (
              <a href={`/news/${form.slug}`} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-lg border border-line px-5 py-2.5 text-sm text-steel hover:bg-canvas"><CheckCircle2 size={16} className="text-green-600" />查看线上页面</a>
            )}
            {job?.status === 'failed' && (
              <button onClick={retry} disabled={busy} className="flex items-center gap-2 rounded-lg border border-signal px-5 py-2.5 text-sm font-semibold text-signal hover:bg-signal/5 disabled:opacity-50"><RefreshCw size={16} />重试生成</button>
            )}
            {editable && (
              <button onClick={publish} disabled={busy} className="flex items-center gap-2 rounded-lg bg-signal px-6 py-2.5 text-sm font-semibold text-panel transition hover:bg-signal-dark disabled:opacity-50"><Send size={16} />{busy ? '发布中...' : '确认发布'}</button>
            )}
          </div>
        </div>
      )}
    </AdminLayout>
  )
}