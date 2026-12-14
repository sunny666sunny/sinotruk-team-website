import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import AdminLayout from '@/components/admin/AdminLayout'
import { Save, ArrowLeft, Upload } from 'lucide-react'
import { NEWS_CATEGORIES } from '@/lib/content/news-presentation'
interface NewsForm {
  slug: string; title: string; date: string; image: string; excerpt: string; content: string
  category: string; seoTitle: string; seoDescription: string; isPublished: boolean
  tags: string; keywords: string; internalLinks: string; externalLinks: string
}

const initial: NewsForm = { slug: '', title: '', date: new Date().toISOString().slice(0, 10), image: '', excerpt: '', content: '', category: '', seoTitle: '', seoDescription: '', isPublished: true, tags: '', keywords: '', internalLinks: '', externalLinks: '' }

const splitLines = (value: string) => value.split('\n').map(s => s.trim()).filter(Boolean)
const auth = () => localStorage.getItem('admin_token') || ''

export default function NewsEdit() {
  const router = useRouter()
  const { id } = router.query
  const isNew = id === 'new'
  const [form, setForm] = useState<NewsForm>(initial)
  const [categoryOptions, setCategoryOptions] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/admin/news-categories', { headers: { Authorization: `Bearer ${auth()}` } })
      .then(r => r.json()).then(d => setCategoryOptions((d.categories || []).map((c: any) => c.name)))
      .catch(() => setCategoryOptions([...NEWS_CATEGORIES]))
  }, [])

  useEffect(() => {
    if (!isNew && id) {
      setLoading(true)
      fetch(`/api/admin/news/${id}`, { headers: { Authorization: `Bearer ${auth()}` } })
        .then(r => r.json()).then(n => setForm({
          slug: n.slug || '', title: n.title || '', date: n.date || '', image: n.image || '',
          excerpt: n.excerpt || '', content: n.content || '', category: n.category || '',
          seoTitle: n.seoTitle || '', seoDescription: n.seoDescription || '',
          isPublished: n.isPublished !== false,
          tags: (n.tags || []).join('\n'), keywords: (n.keywords || []).join('\n'),
          internalLinks: (n.internalLinks || []).join('\n'), externalLinks: (n.externalLinks || []).join('\n'),
        })).catch(() => setError('加载新闻失败'))
        .finally(() => setLoading(false))
    }
  }, [id, isNew])

  const handleUpload = async (file: File) => {
    setUploading(true)
    const fd = new FormData(); fd.append('file', file)
    const res = await fetch('/api/admin/upload', { method: 'POST', headers: { Authorization: `Bearer ${auth()}` }, body: fd })
    const data = await res.json()
    setUploading(false)
    if (data.url) setForm(prev => ({ ...prev, image: data.url }))
  }

  const handleSave = async () => {
    if (!form.slug || !form.title || !form.date || !form.image || !form.excerpt || !form.content) {
      setError('slug、标题、日期、图片、摘要、正文为必填项'); return
    }
    setError('')
    setSaving(true)
    const body: any = {
      ...form,
      tags: splitLines(form.tags), keywords: splitLines(form.keywords),
      internalLinks: splitLines(form.internalLinks), externalLinks: splitLines(form.externalLinks),
    }
    const url = isNew ? '/api/admin/news' : `/api/admin/news/${id}`
    const res = await fetch(url, { method: isNew ? 'POST' : 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${auth()}` }, body: JSON.stringify(body) })
    const data = await res.json()
    setSaving(false)
    if (data.news) router.push('/admin/news')
    else setError(data.error || '保存失败')
  }

  if (loading) {
    return <AdminLayout title="编辑新闻"><div className="flex items-center justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-signal" /></div></AdminLayout>
  }

  return (
    <AdminLayout title={isNew ? '添加新闻' : '编辑新闻'}>
      <div className="max-w-4xl">
        <button onClick={() => router.back()} className="flex items-center gap-2 text-steel hover:text-ink mb-4"><ArrowLeft size={18} /> 返回新闻列表</button>
        {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">{error}</div>}

        <div className="space-y-6">
          <div className="bg-panel rounded-md border border-line p-6">
            <h2 className="text-lg font-semibold mb-4">基本信息</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-ink mb-1">标题 *</label>
                <input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className="w-full px-4 py-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-signal" />
              </div>
              <div>
                <label className="block text-sm font-medium text-ink mb-1">Slug *</label>
                <input value={form.slug} onChange={e => setForm({ ...form, slug: e.target.value })} placeholder="如: howo-6x4-guide" className="w-full px-4 py-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-signal" />
              </div>
              <div>
                <label className="block text-sm font-medium text-ink mb-1">日期 *</label>
                <input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} className="w-full px-4 py-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-signal" />
              </div>
              <div>
                <label className="block text-sm font-medium text-ink mb-1">分类</label>
                <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="w-full px-4 py-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-signal bg-panel">
                  <option value="">未分类</option>
                  {categoryOptions.map(category => <option key={category} value={category}>{category}</option>)}
                </select>
                <p className="mt-1 text-xs text-steel">分类决定前台 /news 页面的筛选 Tab，可在「新闻分类」中创建或修改。</p>
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-ink mb-1">图片 *</label>
                <div className="flex gap-2">
                  <input value={form.image} onChange={e => setForm({ ...form, image: e.target.value })} placeholder="/images/news/xxx.webp" className="flex-1 px-4 py-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-signal" />
                  <label className="flex items-center gap-1 px-3 py-2.5 bg-canvas rounded-lg cursor-pointer hover:bg-signal-soft text-sm"><Upload size={16} /> {uploading ? '...' : '上传'}<input type="file" accept="image/*" className="hidden" onChange={e => e.target.files?.[0] && handleUpload(e.target.files[0])} /></label>
                </div>
                {form.image && <img src={form.image} className="mt-2 w-24 h-24 object-cover rounded border" alt="Preview" />}
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-ink mb-1">摘要 *</label>
                <textarea value={form.excerpt} onChange={e => setForm({ ...form, excerpt: e.target.value })} rows={3} className="w-full px-4 py-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-signal" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-ink mb-1">正文 *</label>
                <textarea value={form.content} onChange={e => setForm({ ...form, content: e.target.value })} rows={12} className="w-full px-4 py-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-signal font-mono" />
              </div>
            </div>
          </div>

          <div className="bg-panel rounded-md border border-line p-6">
            <h2 className="text-lg font-semibold mb-4">SEO</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-ink mb-1">SEO Title</label>
                <input value={form.seoTitle} onChange={e => setForm({ ...form, seoTitle: e.target.value })} className="w-full px-4 py-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-signal" />
              </div>
              <div>
                <label className="block text-sm font-medium text-ink mb-1">SEO Description</label>
                <input value={form.seoDescription} onChange={e => setForm({ ...form, seoDescription: e.target.value })} className="w-full px-4 py-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-signal" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-ink mb-1">关键词（每行一个）</label>
                <textarea value={form.keywords} onChange={e => setForm({ ...form, keywords: e.target.value })} rows={3} className="w-full px-4 py-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-signal" />
              </div>
              <div className="md:col-span-1">
                <label className="block text-sm font-medium text-ink mb-1">内链（每行一个，如 /products/heavy-truck）</label>
                <textarea value={form.internalLinks} onChange={e => setForm({ ...form, internalLinks: e.target.value })} rows={3} className="w-full px-4 py-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-signal" />
              </div>
              <div className="md:col-span-1">
                <label className="block text-sm font-medium text-ink mb-1">标签（每行一个）</label>
                <textarea value={form.tags} onChange={e => setForm({ ...form, tags: e.target.value })} rows={3} className="w-full px-4 py-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-signal" />
              </div>
            </div>
          </div>

          <div className="bg-panel rounded-md border border-line p-6">
            <h2 className="text-lg font-semibold mb-4">设置</h2>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={form.isPublished} onChange={e => setForm({ ...form, isPublished: e.target.checked })} className="rounded" />
              <span className="text-sm">{form.isPublished ? '已发布' : '重新发布此新闻'}</span>
            </label>
          </div>

          <div className="flex justify-end">
            <button onClick={handleSave} disabled={saving} className="flex items-center gap-2 px-6 py-2.5 bg-signal text-panel rounded-lg hover:bg-signal-dark transition disabled:opacity-50">
              <Save size={18} /> {saving ? '保存中...' : '保存新闻'}
            </button>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}