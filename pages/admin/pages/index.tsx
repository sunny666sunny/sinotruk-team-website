import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/router'
import AdminLayout from '@/components/admin/AdminLayout'
import { Plus, Edit, Trash2, Search, FileText, Globe, ExternalLink, Check } from 'lucide-react'

interface PageContent { id: string; title: string; status: string; seoTitle?: string | null; seoDescription?: string | null; updatedAt?: string; createdAt?: string }
interface SeoMeta { path: string; title: string; description: string; keywords?: string | null; ogTitle?: string | null; ogDescription?: string | null; ogImage?: string | null; canonical?: string | null }

const auth = () => localStorage.getItem('admin_token') || ''
const staticPaths = ['/', '/about', '/service', '/contact', '/products', '/parts', '/news', '/terms', '/privacy', '/video', '/shortlist']

function seoScore(p: PageContent) {
  let score = 0
  if (p.seoTitle) score++
  if (p.seoDescription) score++
  return score
}

export default function PagesList() {
  const router = useRouter()
  const [tab, setTab] = useState<'pages' | 'seo'>('pages')
  const [pages, setPages] = useState<PageContent[]>([])
  const [metas, setMetas] = useState<Record<string, SeoMeta>>({})
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [form, setForm] = useState<SeoMeta>({ path: '', title: '', description: '', keywords: '', ogTitle: '', ogDescription: '', ogImage: '', canonical: '' })
  const [saving, setSaving] = useState(false)

  const fetchPages = useCallback(() => {
    setLoading(true)
    const params = new URLSearchParams({ page: String(page), limit: '50' })
    if (search) params.set('search', search)
    if (statusFilter) params.set('status', statusFilter)
    fetch(`/api/admin/pages?${params}`, { headers: { Authorization: `Bearer ${auth()}` } })
      .then(r => r.json()).then(d => { setPages(d.pages || []); setTotalPages(d.totalPages || 1) })
      .catch(() => setError('加载失败'))
      .finally(() => setLoading(false))
  }, [page, search, statusFilter])

  const fetchMetas = useCallback(() => {
    fetch('/api/admin/seo-meta', { headers: { Authorization: `Bearer ${auth()}` } })
      .then(r => r.json()).then(d => {
        const map: Record<string, SeoMeta> = {}
        for (const m of d.metas || []) map[m.path] = m
        setMetas(map)
      }).catch(() => undefined)
  }, [])

  useEffect(() => { if (tab === 'pages') fetchPages() }, [tab, fetchPages])
  useEffect(() => { if (tab === 'seo') fetchMetas() }, [tab, fetchMetas])

  const handleDelete = async (item: PageContent) => {
    if (!confirm(`确定删除页面「${item.title}」？`)) return
    await fetch(`/api/admin/pages/${item.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${auth()}` } })
    fetchPages()
  }

  const openEdit = (m: SeoMeta | undefined, path: string) => {
    setEditing(path)
    setForm(m || { path, title: '', description: '', keywords: '', ogTitle: '', ogDescription: '', ogImage: '', canonical: '' })
  }

  const saveMeta = async () => {
    setSaving(true)
    const body = { ...form }
    for (const k of Object.keys(body)) if ((body as any)[k] === '') (body as any)[k] = null
    const res = await fetch('/api/admin/seo-meta', { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${auth()}` }, body: JSON.stringify(body) })
    setSaving(false)
    if (res.ok) { setEditing(null); fetchMetas() } else { const d = await res.json(); setError(d.error || '保存失败') }
  }

  const deleteMeta = async (path: string) => {
    if (!confirm(`删除 /${path} 的 SEO 配置，恢复为页面默认？`)) return
    await fetch(`/api/admin/seo-meta?path=${path}`, { method: 'DELETE', headers: { Authorization: `Bearer ${auth()}` } })
    fetchMetas()
  }

  return (
    <AdminLayout title="页面管理">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-ink">页面管理</h1>
          <p className="text-sm text-steel mt-1">区块化编辑内容页，管理前端静态页面的 SEO 元信息</p>
        </div>
        <button onClick={() => router.push('/admin/pages/edit')} className="flex items-center gap-2 px-4 py-2 bg-signal text-white rounded-lg hover:bg-signal-dark transition">
          <Plus size={18} /> 添加页面
        </button>
      </div>

      {/* Tab 切换 */}
      <div className="flex gap-1 mb-5 border-b border-line">
        {([['pages', '内容页'], ['seo', '静态页 SEO']] as const).map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition ${tab === key ? 'border-signal text-signal' : 'border-transparent text-steel hover:text-ink'}`}>
            {key === 'pages' ? <FileText size={16} /> : <Globe size={16} />}{label}
          </button>
        ))}
      </div>

      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">{error}</div>}

      {tab === 'pages' ? (
        <>
          <div className="flex flex-wrap gap-2 mb-4 max-w-2xl">
            <input value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { setPage(1); fetchPages() } }} placeholder="搜索页面 ID 或标题..." className="flex-1 min-w-40 px-4 py-2 border border-line rounded-lg text-sm outline-none focus:ring-2 focus:ring-signal/30" />
            <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1) }} className="px-3 py-2 border border-line rounded-lg text-sm bg-panel outline-none focus:ring-2 focus:ring-signal/30">
              <option value="">全部状态</option>
              <option value="published">已发布</option>
              <option value="draft">草稿</option>
            </select>
            <button onClick={() => { setPage(1); fetchPages() }} className="px-4 py-2 bg-canvas rounded-lg hover:bg-signal-soft text-sm"><Search size={16} /></button>
          </div>

          <div className="bg-panel rounded-lg border border-line overflow-hidden">
            {loading ? (
              <div className="overflow-x-auto"><table className="w-full"><tbody>{[0,0,0,0,0].map((_, i) => (
                <tr key={i} className="border-b animate-pulse"><td className="px-4 py-3"><div className="h-4 w-20 rounded bg-canvas" /></td><td className="px-4 py-3"><div className="h-4 w-2/3 rounded bg-canvas" /></td><td className="px-4 py-3"><div className="h-4 w-24 rounded bg-canvas" /></td><td className="px-4 py-3"><div className="h-4 w-16 rounded bg-canvas" /></td></tr>
              ))}</tbody></table></div>
            ) : pages.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <FileText size={40} className="text-steel" />
                <p className="mt-3 font-medium text-ink">暂无内容页</p>
                <p className="mt-1 text-sm text-steel">创建区块化内容页，前端将自动渲染并纳入 sitemap。</p>
                <button onClick={() => router.push('/admin/pages/edit')} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-signal px-4 py-2 text-sm font-medium text-white hover:bg-signal-dark transition">
                  <Plus size={16} /> 添加页面
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead><tr className="border-b bg-panel text-left text-sm font-medium text-steel">
                    <th className="px-4 py-3">标题</th>
                    <th className="px-4 py-3">URL</th>
                    <th className="px-4 py-3">状态</th>
                    <th className="px-4 py-3">SEO 完整度</th>
                    <th className="px-4 py-3">更新时间</th>
                    <th className="px-4 py-3 text-right">操作</th>
                  </tr></thead>
                  <tbody>
                    {pages.map(item => (
                      <tr key={item.id} className="border-b hover:bg-canvas">
                        <td className="px-4 py-3 text-sm font-medium">{item.title}</td>
                        <td className="px-4 py-3"><a href={`/${item.id}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-signal font-mono hover:underline">/{item.id}<ExternalLink size={13} /></a></td>
                        <td className="px-4 py-3"><span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${item.status === 'published' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>{item.status === 'published' ? '已发布' : '草稿'}</span></td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${seoScore(item) === 2 ? 'bg-emerald-50 text-emerald-700' : seoScore(item) === 1 ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-600'}`}>
                            {seoScore(item) === 2 ? <Check size={12} /> : null}{seoScore(item) === 2 ? '完整' : seoScore(item) === 1 ? '部分' : '缺失'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-steel">{item.updatedAt ? new Date(item.updatedAt).toLocaleDateString('zh-CN') : '—'}</td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-2">
                            <button onClick={() => router.push(`/admin/pages/edit?id=${encodeURIComponent(item.id)}`)} className="p-1.5 text-steel hover:bg-canvas hover:text-signal rounded"><Edit size={16} /></button>
                            <button onClick={() => handleDelete(item)} className="p-1.5 text-red-600 hover:bg-red-50 rounded"><Trash2 size={16} /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-4">
              {Array.from({ length: totalPages }, (_, i) => (
                <button key={i} onClick={() => setPage(i + 1)} className={`px-3 py-1 rounded text-sm ${page === i + 1 ? 'bg-signal text-white' : 'bg-canvas hover:bg-signal-soft'}`}>{i + 1}</button>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="bg-panel rounded-lg border border-line overflow-hidden">
          <div className="border-b px-5 py-4">
            <p className="text-sm text-steel">前端静态页面的 SEO 元信息在此管理，保存后自动注入前端 <code className="text-signal-dark">Head</code> 并触发 ISR 重新生成。未配置的页面使用代码内默认值。</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead><tr className="border-b bg-panel text-left text-sm font-medium text-steel">
                <th className="px-5 py-3">路径</th>
                <th className="px-5 py-3">SEO 标题</th>
                <th className="px-5 py-3">状态</th>
                <th className="px-5 py-3 text-right">操作</th>
              </tr></thead>
              <tbody>
                {staticPaths.map(path => {
                  const m = metas[path]
                  return (
                    <tr key={path} className="border-b hover:bg-canvas">
                      <td className="px-5 py-3 text-sm font-mono text-signal">{path}</td>
                      <td className="px-5 py-3 text-sm text-steel max-w-md truncate">{m?.title || '未配置'}</td>
                      <td className="px-5 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${m ? 'bg-emerald-50 text-emerald-700' : 'bg-canvas text-steel'}`}>{m ? '已配置' : '默认'}</span></td>
                      <td className="px-5 py-3">
                        <div className="flex justify-end gap-2">
                          <button onClick={() => openEdit(m, path)} className="p-1.5 text-steel hover:bg-canvas hover:text-signal rounded"><Edit size={16} /></button>
                          {m && <button onClick={() => deleteMeta(path)} className="p-1.5 text-red-600 hover:bg-red-50 rounded"><Trash2 size={16} /></button>}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 静态页 SEO 编辑抽屉 */}
      {editing && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-black/40" onClick={() => setEditing(null)} />
          <aside className="relative flex h-full w-full max-w-lg flex-col bg-panel shadow-lg">
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <h2 className="font-semibold text-ink">编辑 SEO — <span className="font-mono text-signal">{editing}</span></h2>
              <button onClick={() => setEditing(null)} className="rounded-lg p-1.5 text-steel hover:bg-canvas">✕</button>
            </div>
            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
              <label className="block text-sm"><span className="mb-1 block font-medium">SEO 标题 *</span><input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="页面标题 | SINOTRUK TEAM" className="w-full rounded-lg border border-line px-3 py-2 outline-none focus:ring-2 focus:ring-signal/30" /></label>
              <label className="block text-sm"><span className="mb-1 block font-medium">SEO 描述 *</span><textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} rows={3} className="w-full rounded-lg border border-line px-3 py-2 outline-none focus:ring-2 focus:ring-signal/30" /></label>
              <label className="block text-sm"><span className="mb-1 block font-medium">关键词</span><input value={form.keywords || ''} onChange={e => setForm({ ...form, keywords: e.target.value })} className="w-full rounded-lg border border-line px-3 py-2 outline-none focus:ring-2 focus:ring-signal/30" /></label>
              <label className="block text-sm"><span className="mb-1 block font-medium">Canonical URL</span><input value={form.canonical || ''} onChange={e => setForm({ ...form, canonical: e.target.value })} placeholder="https://example.com/about" className="w-full rounded-lg border border-line px-3 py-2 outline-none focus:ring-2 focus:ring-signal/30" /></label>
              <div className="border-t border-line pt-4">
                <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-steel">社交分享 (Open Graph)</p>
                <div className="space-y-3">
                  <label className="block text-sm"><span className="mb-1 block font-medium">og:title</span><input value={form.ogTitle || ''} onChange={e => setForm({ ...form, ogTitle: e.target.value })} className="w-full rounded-lg border border-line px-3 py-2 outline-none focus:ring-2 focus:ring-signal/30" /></label>
                  <label className="block text-sm"><span className="mb-1 block font-medium">og:description</span><input value={form.ogDescription || ''} onChange={e => setForm({ ...form, ogDescription: e.target.value })} className="w-full rounded-lg border border-line px-3 py-2 outline-none focus:ring-2 focus:ring-signal/30" /></label>
                  <label className="block text-sm"><span className="mb-1 block font-medium">og:image</span><input value={form.ogImage || ''} onChange={e => setForm({ ...form, ogImage: e.target.value })} placeholder="/images/..." className="w-full rounded-lg border border-line px-3 py-2 outline-none focus:ring-2 focus:ring-signal/30" /></label>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-line px-6 py-4">
              <button onClick={() => setEditing(null)} className="rounded-lg px-4 py-2 text-sm text-steel hover:bg-canvas">取消</button>
              <button onClick={saveMeta} disabled={saving} className="rounded-lg bg-signal px-4 py-2 text-sm font-medium text-white hover:bg-signal-dark disabled:opacity-50">{saving ? '保存中...' : '保存'}</button>
            </div>
          </aside>
        </div>
      )}
    </AdminLayout>
  )
}
