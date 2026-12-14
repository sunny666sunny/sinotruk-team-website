import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import AdminLayout from '@/components/admin/AdminLayout'
import { Plus, Edit, Trash2, Search, Newspaper } from 'lucide-react'
import { NEWS_CATEGORIES } from '@/lib/content/news-presentation'

interface News { id: string; slug: string; title: string; date: string; image: string; excerpt: string; category?: string | null; isPublished: boolean }

export default function NewsList() {
  const router = useRouter()
  const [news, setNews] = useState<News[]>([])
  const [categoryOptions, setCategoryOptions] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [error, setError] = useState('')

  const token = () => localStorage.getItem('admin_token')

  useEffect(() => {
    fetch('/api/admin/news-categories', { headers: { Authorization: `Bearer ${token()}` } })
      .then(r => r.json()).then(d => setCategoryOptions((d.categories || []).map((c: any) => c.name)))
      .catch(() => setCategoryOptions([...NEWS_CATEGORIES]))
  }, [])

  const fetchNews = () => {
    setLoading(true)
    const params = new URLSearchParams({ page: String(page), limit: '20' })
    if (search) params.set('search', search)
    if (categoryFilter) params.set('category', categoryFilter)
    fetch(`/api/admin/news?${params}`, { headers: { Authorization: `Bearer ${token()}` } })
      .then(r => r.json()).then(d => { setNews(d.news || []); setTotalPages(d.totalPages || 1); if (d.categoryCounts) setCounts(d.categoryCounts) })
      .catch(() => setError('加载失败'))
      .finally(() => setLoading(false))
  }
  useEffect(() => { fetchNews() }, [page, categoryFilter])

  const handleDelete = async (item: News) => {
    if (!confirm(`确定下架「${item.title}」？下架后前台不再展示，可在编辑页重新发布。`)) return
    await fetch(`/api/admin/news/${item.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token()}` } })
    fetchNews()
  }

  return (
    <AdminLayout title="新闻管理">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-ink">新闻管理</h1>
          <p className="text-sm text-steel mt-1">管理所有新闻文章与动态</p>
        </div>
        <button onClick={() => router.push('/admin/news/new')} className="flex items-center gap-2 px-4 py-2 bg-signal text-panel rounded-lg hover:bg-signal-dark transition">
          <Plus size={18} /> 添加新闻
        </button>
      </div>

      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">{error}</div>}

      <div className="flex flex-wrap gap-2 mb-3 max-w-xl">
        <input value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => e.key === 'Enter' && (() => { setPage(1); fetchNews() })()} placeholder="搜索标题或摘要..." className="flex-1 min-w-48 px-4 py-2 border border-line rounded-lg text-sm outline-none focus:ring-2 focus:ring-signal/30" />
        <select value={categoryFilter} onChange={e => { setCategoryFilter(e.target.value); setPage(1) }} className="px-3 py-2 border border-line rounded-lg text-sm bg-panel outline-none focus:ring-2 focus:ring-signal/30">
          <option value="">全部分类</option>
          {categoryOptions.map(category => <option key={category} value={category}>{category}</option>)}
        </select>
        <button onClick={() => { setPage(1); fetchNews() }} className="px-4 py-2 bg-canvas rounded-lg hover:bg-signal-soft text-sm"><Search size={16} /></button>
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        {['', ...categoryOptions].map(category => {
          const label = category === '' ? '全部' : category
          const count = category === '' ? Object.values(counts).reduce((sum, n) => sum + n, 0) : (counts[category] || 0)
          return (
            <button key={label} onClick={() => { setCategoryFilter(category); setPage(1) }} className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${categoryFilter === category ? 'border-signal bg-signal text-white' : 'border-line text-steel hover:border-signal/50 hover:text-signal'}`}>
              {label} <span className={categoryFilter === category ? 'text-white/80' : 'text-steel/70'}>{count}</span>
            </button>
          )
        })}
      </div>

      <div className="bg-panel rounded-md border border-line overflow-hidden">
        {loading ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <tbody>
                {[0,0,0,0,0].map((_, i) => (
                  <tr key={i} className="border-b animate-pulse">
                    <td className="px-4 py-3"><div className="h-12 w-12 rounded bg-canvas" /></td>
                    <td className="px-4 py-3 space-y-2"><div className="h-4 w-2/3 rounded bg-canvas" /><div className="h-3 w-1/3 rounded bg-canvas" /></td>
                    <td className="px-4 py-3"><div className="h-4 w-20 rounded bg-canvas" /></td>
                    <td className="px-4 py-3"><div className="h-4 w-16 rounded bg-canvas" /></td>
                    <td className="px-4 py-3"><div className="h-5 w-14 rounded-full bg-canvas" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : news.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Newspaper size={40} className="text-steel" />
            <p className="mt-3 font-medium text-ink">暂无新闻数据</p>
            <p className="mt-1 text-sm text-steel">发布您的第一篇新闻文章，沉淀行业动态。</p>
            <button onClick={() => router.push('/admin/news/new')} className="mt-4 inline-flex items-center gap-2 rounded bg-signal px-4 py-2 text-sm font-medium text-panel hover:bg-signal-dark transition">
              <Plus size={16} /> 添加新闻
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b bg-panel text-left text-sm font-medium text-steel">
                  <th className="px-4 py-3 w-16">图片</th>
                  <th className="px-4 py-3">标题</th>
                  <th className="px-4 py-3">日期</th>
                  <th className="px-4 py-3">分类</th>
                  <th className="px-4 py-3">状态</th>
                  <th className="px-4 py-3 text-right">操作</th>
                </tr>
              </thead>
              <tbody>
                {news.map(item => (
                  <tr key={item.id} className="border-b hover:bg-canvas">
                    <td className="px-4 py-3">
                      {item.image ? <img src={item.image} className="w-12 h-12 object-cover rounded" alt="" /> : <div className="w-12 h-12 bg-canvas rounded" />}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-sm font-medium">{item.title}</p>
                      <p className="text-xs text-steel font-mono">{item.slug}</p>
                    </td>
                    <td className="px-4 py-3 text-sm text-steel">{item.date}</td>
                    <td className="px-4 py-3 text-sm text-steel">{item.category || '-'}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs ${item.isPublished ? 'bg-emerald-50 text-emerald-700' : 'bg-canvas text-steel'}`}>
                        {item.isPublished ? '已发布' : '已下架'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <button onClick={() => router.push(`/admin/news/${item.id}`)} className="p-1.5 text-steel hover:bg-canvas hover:text-signal rounded"><Edit size={16} /></button>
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
            <button key={i} onClick={() => setPage(i + 1)} className={`px-3 py-1 rounded text-sm ${page === i + 1 ? 'bg-signal text-panel' : 'bg-canvas hover:bg-signal-soft'}`}>{i + 1}</button>
          ))}
        </div>
      )}
    </AdminLayout>
  )
}