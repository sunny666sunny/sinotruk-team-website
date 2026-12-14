import { useEffect, useState } from 'react'
import AdminLayout from '@/components/admin/AdminLayout'
import Link from 'next/link'
import { Rss, ListChecks, Search, ArrowRight, Cpu, Wand2, FileUp, ExternalLink } from 'lucide-react'

type Job = { id: string; status: string; createdAt: string; sourceTitle: string | null }
type Source = { id: string; name: string; enabled: boolean; dailyLimit: number }
type Health = { siteUrlConfigured: boolean; indexNowConfigured: boolean }

type Data = {
  jobs: Job[]
  sources: Source[]
  health: Health | null
}

const JOB_STATUS: Record<string, string> = {
  queued: '待处理', processing: '生成中', draft: '待审批', published: '已发布', failed: '失败',
}

export default function AiToolPage() {
  const [data, setData] = useState<Data>({ jobs: [], sources: [], health: null })
  const [running, setRunning] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [cv, setCv] = useState({ topic: '', links: '', useSearch: false })
  const [files, setFiles] = useState<FileList | null>(null)
  const [generating, setGenerating] = useState(false)
  const [result, setResult] = useState('')

  const load = () => Promise.all([
    fetch('/api/admin/content-jobs').then((r) => r.json()),
    fetch('/api/admin/content-sources').then((r) => r.json()),
    fetch('/api/admin/seo/health').then((r) => r.json()),
  ]).then(([jobs, sources, seo]) => setData({ jobs: jobs.jobs || [], sources: sources.sources || [], health: seo.health || null })).catch(() => {})

  useEffect(() => {
    load().catch(() => {})
  }, [])

  const generate = (jobId: string) => {
    setRunning(jobId)
    setError('')
    fetch('/api/admin/ai/generate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jobId }) })
      .then(async (r) => { const d = await r.json(); if (!r.ok) throw new Error(d.error || '生成失败'); return d })
      .then(() => load())
      .catch((e) => setError(e instanceof Error ? e.message : '生成失败'))
      .finally(() => setRunning(null))
  }

  const crossGenerate = async () => {
    if (!cv.topic.trim() && !cv.links.trim() && !files?.length) { setError('请填写主题，或提供来源链接/上传文件'); return }
    setGenerating(true); setError(''); setResult('')
    const fd = new FormData()
    if (cv.topic.trim()) fd.append('topic', cv.topic.trim())
    if (cv.links.trim()) fd.append('links', cv.links.trim())
    if (cv.useSearch) fd.append('useSearch', '1')
    if (files) for (const f of Array.from(files)) fd.append('files', f)
    try {
      const r = await fetch('/api/admin/ai/crossverify', { method: 'POST', headers: { Authorization: `Bearer ${localStorage.getItem('admin_token') || ''}` }, body: fd })
      const d = await r.json()
      if (!r.ok) throw new Error(d.error || '生成失败')
      setResult(JSON.stringify(d.result))
      load()
    } catch (e) { setError(e instanceof Error ? e.message : '生成失败') }
    finally { setGenerating(false) }
  }

  const statusCounts = data.jobs.reduce<Record<string, number>>((acc, job) => {
    acc[job.status] = (acc[job.status] || 0) + 1
    return acc
  }, {})
  const enabledSources = data.sources.filter((s) => s.enabled).length

  const pipeline = [
    { key: 'sources', label: '内容来源', value: `${enabledSources}/${data.sources.length}`, hint: '启用中的 RSS 源', href: '/admin/content-sources', icon: Rss },
    { key: 'jobs', label: '内容任务', value: String(data.jobs.length), hint: '累计抓取并生成', href: '/admin/content-jobs', icon: Cpu },
    { key: 'published', label: '已发布', value: String(statusCounts['published'] || 0), hint: '经 AI 生成并发布', href: '/admin/content-jobs', icon: ListChecks },
    { key: 'seo', label: 'SEO 健康', value: data.health ? (data.health.siteUrlConfigured ? '已配置' : '未配置') : '—', hint: '站点地址与提交配置', href: '/admin/seo', icon: Search },
  ] as const

  const ready = [data.health?.siteUrlConfigured, data.health?.indexNowConfigured]

  return (
    <AdminLayout title="AI 工具">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-ink">AI 内容自动化工作台</h2>
        <p className="mt-1 text-sm text-steel">从 RSS 来源抓取资讯 → AI 生成原创新闻草稿 → 人工审批后发布，全程可追踪。</p>
      </div>

      <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm leading-6 text-amber-800">
        工作流：<b>内容来源</b>（添加并启用 RSS 源）→ <b>内容任务</b>（AI 依据事实包生成英文采购型原文草稿）→ 在新闻管理内人工审批发布。<span className={ready.some(Boolean) ? '' : 'font-semibold'}>建议在「SEO 优化」中完成站点地址与索引提交配置。</span>
      </div>

      <div className="mb-6 rounded-md border border-line bg-panel p-6">
        <div className="flex items-center gap-2"><Wand2 size={18} className="text-signal" /><h3 className="font-semibold">多源交叉校验 · 一键整页生成</h3></div>
        <p className="mt-1 text-sm text-steel">填入主题，并粘贴多个来源链接（每行一个）或上传 .txt/.md 素材。AI 逐源提取事实、标注「多源一致 / 单源」，据此生成原文草稿并进入审核工作台。</p>
        <div className="mt-4 space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-ink">内容主题（英文）</label>
            <input value={cv.topic} onChange={(e) => setCv({ ...cv, topic: e.target.value })} placeholder="例如：HOWO 8x4 dump truck procurement guide" className="w-full rounded-lg border border-line px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-signal" />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-ink">来源链接（每行一个，可多源交叉校验）</label>
            <textarea value={cv.links} onChange={(e) => setCv({ ...cv, links: e.target.value })} rows={4} placeholder={'https://publisher.example/article-1\nhttps://publisher.example/article-2'} className="w-full rounded-lg border border-line px-3 py-2.5 font-mono text-sm outline-none focus:ring-2 focus:ring-signal" />
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 rounded-lg border border-dashed border-line px-4 py-2.5 text-sm text-steel transition hover:border-signal hover:text-signal cursor-pointer">
              <FileUp size={16} />选择素材文件（.txt/.md）
              <input type="file" multiple accept=".txt,.md,.markdown,.csv" className="hidden" onChange={(e) => setFiles(e.target.files)} />
            </label>
            {!!files?.length && <span className="text-xs text-steel">{files.length} 个文件已选</span>}
            <label className="flex cursor-pointer items-center gap-2 text-sm text-steel">
              <input type="checkbox" checked={cv.useSearch} onChange={(e) => setCv({ ...cv, useSearch: e.target.checked })} className="h-4 w-4 rounded border-line text-signal focus:ring-signal" />
              联网检索补全缺失内容（Serper，需先在 系统设置 → AI 服务配置 填入 Key）
            </label>
            <button onClick={crossGenerate} disabled={generating} className="flex items-center gap-2 rounded-lg bg-signal px-6 py-2.5 text-sm font-semibold text-panel transition hover:bg-signal-dark disabled:opacity-50">
              <Wand2 size={16} />{generating ? '生成中…' : '交叉校验并生成草稿'}
            </button>
            {result && (
              <div className="flex flex-col gap-1 text-sm">
                {(() => { try { const r = JSON.parse(result).result; return r && <span className="text-steel">联网检索补全 <b className="text-signal">{r.searchHits ?? 0}</b> 条来源 · 多源一致 <b className="text-signal">{r.corroborated}</b> / 单源 <b>{r.single}</b></span> } catch { return null } })()}
                <a href="/admin/content-jobs" className="flex items-center gap-1 font-medium text-signal hover:underline">草稿已生成，前往审核工作台 <ExternalLink size={14} /></a>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        {pipeline.map(({ key, label, value, hint, href, icon: Icon }) => (
          <Link key={key} href={href} className="group rounded-md border border-line bg-panel p-5 transition hover:border-signal/40 hover:shadow-sm">
            <div className="flex items-center justify-between">
              <span className="flex h-9 w-9 items-center justify-center rounded-sm bg-signal-soft text-signal-dark"><Icon size={18} /></span>
              <ArrowRight size={16} className="text-line transition group-hover:translate-x-0.5 group-hover:text-signal" />
            </div>
            <p className="mt-4 text-sm font-medium text-steel">{label}</p>
            <p className="mt-1 text-2xl font-bold tabular-nums tracking-tight text-ink">{value}</p>
            <p className="mt-1 text-xs text-steel">{hint}</p>
          </Link>
        ))}
      </div>

      {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      <div className="mt-6 overflow-hidden rounded-md border border-line bg-panel">
        <div className="border-b px-6 py-4"><h3 className="font-semibold">最近任务进度</h3></div>
        <table className="min-w-full text-left text-sm">
          <thead className="bg-panel text-steel">
            <tr><th className="px-4 py-3">来源标题</th><th className="px-4 py-3">状态</th><th className="px-4 py-3">创建时间</th><th className="px-4 py-3 text-right">操作</th></tr>
          </thead>
          <tbody className="divide-y">
            {data.jobs.slice(0, 8).map((job) => (
              <tr key={job.id}>
                <td className="px-4 py-3">{job.sourceTitle || '—'}</td>
                <td className="px-4 py-3"><span className="rounded-full bg-canvas px-2 py-0.5 text-xs">{JOB_STATUS[job.status] || job.status}</span></td>
                <td className="px-4 py-3 text-steel">{new Date(job.createdAt).toLocaleString('zh-CN')}</td>
                <td className="px-4 py-3 text-right">
                  {job.status === 'queued' && (
                    <button onClick={() => generate(job.id)} disabled={running === job.id} className="rounded bg-signal px-3 py-1.5 text-xs font-semibold text-panel disabled:opacity-50">
                      {running === job.id ? '生成中…' : '生成草稿'}
                    </button>
                  )}
                  {job.status === 'failed' && <span className="text-xs text-steel">点击列表刷新重试</span>}
                </td>
              </tr>
            ))}
            {!data.jobs.length && <tr><td colSpan={4} className="px-4 py-8 text-center text-steel">暂无内容任务，先到「内容来源」添加并启用 RSS 源。</td></tr>}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  )
}