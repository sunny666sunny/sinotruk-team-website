import { useEffect, useState } from 'react'
import Link from 'next/link'
import AdminLayout from '@/components/admin/AdminLayout'
import { Package, Newspaper, Wrench, Mail, Layers, FileText, Image, Rss, ListChecks, AlertCircle, ArrowRight } from 'lucide-react'

const TOKEN = () => localStorage.getItem('admin_token') || ''

type Health = { siteUrlConfigured?: boolean; indexNowConfigured?: boolean }
type Jobs = Record<string, number>

type Stat = {
  products: number
  news: number
  parts: number
  inquiries: number
  categories: number
  pages: number
  media: number
  jobs: Jobs
  sourcesEnabled: number
  sourcesTotal: number
  health: Health | null
}

const EMPTY: Stat = {
  products: 0, news: 0, parts: 0, inquiries: 0, categories: 0, pages: 0, media: 0,
  jobs: {}, sourcesEnabled: 0, sourcesTotal: 0, health: null,
}

const JOB_LABEL: Record<string, string> = {
  queued: '待处理', processing: '生成中', draft: '待审批', published: '已发布', failed: '失败',
}
const JOB_COLOR: Record<string, string> = {
  queued: 'bg-canvas text-steel', processing: 'bg-amber-50 text-amber-700',
  draft: 'bg-signal-soft text-signal-dark', published: 'bg-emerald-50 text-emerald-700', failed: 'bg-red-50 text-red-700',
}

function useCountUp(value: number) {
  const [shown, setShown] = useState(0)
  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
    if (reduce || value <= 0) { setShown(value); return }
    let raf = 0
    const start = performance.now()
    const duration = 600
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration)
      setShown(Math.round(value * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value])
  return shown
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stat>(EMPTY)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const headers = { Authorization: `Bearer ${TOKEN()}` }
    const json = (url: string) => fetch(url, { headers }).then((r) => r.json())
    Promise.all([
      json('/api/admin/products').then((d) => d?.total || 0).catch(() => 0),
      json('/api/admin/news').then((d) => d?.total || 0).catch(() => 0),
      json('/api/admin/parts').then((d) => d?.total || 0).catch(() => 0),
      json('/api/admin/categories').then((d) => d?.categories?.length || 0).catch(() => 0),
      json('/api/admin/pages').then((d) => d?.total || 0).catch(() => 0),
      json('/api/admin/media').then((d) => d?.total || 0).catch(() => 0),
      json('/api/admin/inquiries').then((d) => d?.inquiries?.length || 0).catch(() => 0),
      json('/api/admin/content-jobs').then((d) => { const jobs: any[] = d?.jobs || []; return jobs.reduce<Jobs>((a, j) => { a[j.status] = (a[j.status] || 0) + 1; return a }, {}) }).catch(() => ({})),
      json('/api/admin/content-sources').then((d) => ({ sources: d?.sources || [] })).catch(() => ({ sources: [] })),
      json('/api/admin/seo/health').then((d) => d?.health || null).catch(() => null),
    ]).then(([products, news, parts, categories, pages, media, inquiries, jobs, sources, health]) => {
      const list = sources.sources
      setStats({ products, news, parts, categories, pages, media, inquiries, jobs, sourcesEnabled: list.filter((s: any) => s.enabled).length, sourcesTotal: list.length, health })
    }).finally(() => setLoading(false))
  }, [])

  const primary = [
    { label: '产品管理', value: stats.products, href: '/admin/products', icon: Package },
    { label: '新闻管理', value: stats.news, href: '/admin/news', icon: Newspaper },
    { label: '配件管理', value: stats.parts, href: '/admin/parts', icon: Wrench },
    { label: '询盘管理', value: stats.inquiries, href: '/admin/inquiries', icon: Mail },
  ]
  const resources = [
    { label: '分类管理', value: stats.categories, href: '/admin/products/categories', icon: Layers },
    { label: '页面管理', value: stats.pages, href: '/admin/pages', icon: FileText },
    { label: '媒体库', value: stats.media, href: '/admin/media', icon: Image },
  ]
  const jobKeys = Object.keys(JOB_LABEL).filter((k) => stats.jobs[k] > 0)
  const ready = stats.health?.siteUrlConfigured && stats.health?.indexNowConfigured

  return (
    <AdminLayout title="仪表盘">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-ink">内容运营看板</h2>
        <p className="mt-1 text-sm text-steel">站点内容与自动化状态概览</p>
      </div>

      {!ready && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <div className="flex-1">
            <p className="font-semibold">SEO 提交尚未完全配置</p>
            <p className="mt-0.5">请前往「SEO 优化」配置站点地址与索引进度提交，以便搜索引擎收录发布内容。</p>
          </div>
          <Link href="/admin/seo" className="flex shrink-0 items-center gap-1 font-medium text-amber-900 hover:underline">去配置 <ArrowRight size={14} /></Link>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {primary.map(({ label, value, href, icon: Icon }) => {
          const shown = useCountUp(value)
          return (
            <Link key={href} href={href} className="group rounded-md border border-line bg-panel p-5 transition hover:border-signal/40 hover:shadow-sm">
              <div className="flex items-center justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-sm bg-signal-soft text-signal-dark"><Icon size={18} /></span>
                <ArrowRight size={16} className="text-line transition group-hover:translate-x-0.5 group-hover:text-signal" />
              </div>
              <p className="mt-4 text-sm font-medium text-steel">{label}</p>
              <p className="mt-1 text-3xl font-bold tabular-nums tracking-tight text-ink">{loading ? '—' : shown}</p>
            </Link>
          )
        })}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <div className="rounded-md border border-line bg-panel p-5">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-ink"><ListChecks size={16} className="text-signal" />内容任务</h3>
            <Link href="/admin/content-jobs" className="text-xs text-signal hover:underline">查看全部</Link>
          </div>
          <div className="mt-4 space-y-2">
            {jobKeys.length ? jobKeys.map((k) => (
              <div key={k} className="flex items-center justify-between text-sm">
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${JOB_COLOR[k] || 'bg-canvas text-ink'}`}>{JOB_LABEL[k]}</span>
                <span className="text-ink">{stats.jobs[k]}</span>
              </div>
            )) : <p className="py-4 text-center text-sm text-steel">暂无内容任务</p>}
          </div>
        </div>

        <div className="rounded-md border border-line bg-panel p-5">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-ink"><Rss size={16} className="text-signal" />内容来源</h3>
            <Link href="/admin/content-sources" className="text-xs text-signal hover:underline">管理来源</Link>
          </div>
          <p className="mt-4 text-3xl font-bold tabular-nums tracking-tight text-ink">{loading ? '—' : stats.sourcesEnabled}<span className="text-base font-normal text-steel"> / {stats.sourcesTotal}</span></p>
          <p className="mt-1 text-sm text-steel">启用中的 RSS 来源</p>
        </div>

        <div className="rounded-md border border-line bg-panel p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-ink"><Layers size={16} className="text-signal" />资源管理</h3>
          <div className="mt-4 space-y-3">
            {resources.map(({ label, value, href, icon: Icon }) => (
              <Link key={href} href={href} className="flex items-center gap-3 rounded-lg px-2 py-1.5 transition hover:bg-canvas">
                <div className="flex h-8 w-8 items-center justify-center rounded-md bg-canvas text-steel"><Icon size={15} /></div>
                <span className="flex-1 text-sm text-ink">{label}</span>
                <span className="text-sm font-semibold text-ink">{loading ? '—' : value}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}