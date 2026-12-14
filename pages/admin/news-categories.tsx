import { useState, useEffect } from 'react'
import AdminLayout from '@/components/admin/AdminLayout'
import { Plus, Pencil, Trash2, X, Tags } from 'lucide-react'

interface NewsCategory { id: string; name: string; description: string | null; sortOrder: number; isActive: boolean; newsCount: number }

const EMPTY_FORM = { id: '', name: '', description: '', sortOrder: 0, isActive: true }

export default function NewsCategoriesPage() {
  const [categories, setCategories] = useState<NewsCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [form, setForm] = useState(EMPTY_FORM)

  const auth = () => localStorage.getItem('admin_token')
  const headers = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${auth()}` })

  const fetchCategories = () => {
    fetch('/api/admin/news-categories', { headers: { Authorization: `Bearer ${auth()}` } })
      .then(r => r.json()).then(d => { setCategories(d.categories || []); setError('') })
      .catch(() => setError('加载失败'))
      .finally(() => setLoading(false))
  }
  useEffect(fetchCategories, [])

  const save = async () => {
    if (!form.name.trim()) return setError('分类名称不能为空')
    setError('')
    const url = form.id ? `/api/admin/news-categories?id=${encodeURIComponent(form.id)}` : '/api/admin/news-categories'
    const r = await fetch(url, { method: form.id ? 'PUT' : 'POST', headers: headers(), body: JSON.stringify(form) })
    const d = await r.json()
    if (!r.ok) return setError(d.error || '保存失败')
    setForm(EMPTY_FORM)
    fetchCategories()
  }

  const remove = async (row: NewsCategory) => {
    if (!window.confirm(`确定删除分类「${row.name}」？`)) return
    setError('')
    const r = await fetch(`/api/admin/news-categories?id=${encodeURIComponent(row.id)}`, { method: 'DELETE', headers: { Authorization: `Bearer ${auth()}` } })
    const d = await r.json()
    if (!r.ok) return setError(d.error || '删除失败')
    fetchCategories()
  }

  return <AdminLayout title="新闻分类">
    <div className="flex items-center justify-between mb-6">
      <div><h1 className="text-xl font-semibold text-ink">新闻分类</h1><p className="mt-1 text-sm text-steel">管理新闻分类，删除前需先清空该分类下的新闻。</p></div>
    </div>

    {error && <div className="mb-4 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

    <div className="mb-6 rounded-xl border border-line bg-panel p-5">
      <div className="mb-4 flex items-center gap-2 text-sm font-medium text-ink"><Tags size={16} />{form.id ? '编辑分类' : '新增分类'}{form.id && <button onClick={() => setForm(EMPTY_FORM)} className="ml-auto inline-flex items-center gap-1 text-xs text-steel hover:text-signal"><X size={14} />取消编辑</button>}</div>
      <div className="grid gap-4 md:grid-cols-2">
        <div><label className="mb-1 block text-xs font-medium text-ink">分类名称 *</label><input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="如：Factory Update" className="w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-signal/30" /></div>
        <div><label className="mb-1 block text-xs font-medium text-ink">排序</label><input type="number" value={form.sortOrder} onChange={e => setForm({ ...form, sortOrder: Number(e.target.value) || 0 })} className="w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-signal/30" /></div>
        <div className="md:col-span-2"><label className="mb-1 block text-xs font-medium text-ink">描述</label><input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="分类说明（可选）" className="w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-signal/30" /></div>
      </div>
      <label className="mt-4 flex items-center gap-2 text-sm text-ink"><input type="checkbox" checked={form.isActive} onChange={e => setForm({ ...form, isActive: e.target.checked })} className="h-4 w-4 accent-[var(--signal)]" />启用（前台显示）</label>
      <button onClick={save} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-signal px-4 py-2 text-sm font-medium text-white hover:bg-signal-dark"><Plus size={16} />{form.id ? '保存修改' : '创建分类'}</button>
    </div>

    <div className="overflow-hidden rounded-xl border border-line bg-panel">
      {loading ? <div className="space-y-3 p-5">{[...Array(4)].map((_, i) => <div key={i} className="h-12 animate-pulse rounded-lg bg-canvas" />)}</div>
        : categories.length === 0 ? <div className="p-10 text-center text-sm text-steel">暂无分类，请在上方创建。</div>
        : <table className="w-full text-sm">
          <thead><tr className="border-b border-line text-left text-xs uppercase tracking-wider text-steel">
            <th className="px-4 py-3">名称</th><th className="px-4 py-3">描述</th><th className="px-4 py-3 text-center">文章数</th><th className="px-4 py-3 text-center">排序</th><th className="px-4 py-3 text-center">状态</th><th className="px-4 py-3 text-right">操作</th>
          </tr></thead>
          <tbody>
            {categories.map(row => <tr key={row.id} className="border-b border-line last:border-0 hover:bg-canvas/60">
              <td className="px-4 py-3 font-medium text-ink">{row.name}</td>
              <td className="px-4 py-3 text-steel">{row.description || '—'}</td>
              <td className="px-4 py-3 text-center text-steel">{row.newsCount}</td>
              <td className="px-4 py-3 text-center text-steel">{row.sortOrder}</td>
              <td className="px-4 py-3 text-center">{row.isActive ? <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs text-green-700">启用</span> : <span className="rounded-full bg-canvas px-2 py-0.5 text-xs text-steel">停用</span>}</td>
              <td className="px-4 py-3 text-right">
                <button onClick={() => setForm({ id: row.id, name: row.name, description: row.description || '', sortOrder: row.sortOrder, isActive: row.isActive })} className="p-1.5 text-steel hover:bg-canvas hover:text-signal rounded" title="编辑"><Pencil size={16} /></button>
                <button onClick={() => remove(row)} className="p-1.5 text-steel hover:bg-canvas hover:text-red-600 rounded" title="删除"><Trash2 size={16} /></button>
              </td>
            </tr>)}
          </tbody>
        </table>}
    </div>
  </AdminLayout>
}
