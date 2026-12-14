import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import AdminLayout from '@/components/admin/AdminLayout'
import { Save, ArrowLeft, Upload } from 'lucide-react'

interface Category { id: string; name: string; subcategories: { id: string; name: string }[] }

const auth = () => localStorage.getItem('admin_token') || ''

export default function NewProduct() {
  const router = useRouter()
  const [form, setForm] = useState({ id: '', name: '', categoryId: '', subcategoryId: '', description: '', image: '', bannerImage: '', isActive: true, sortOrder: 0 })
  const [categories, setCategories] = useState<Category[]>([])
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState<string | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/admin/categories', { headers: { Authorization: `Bearer ${auth()}` } })
      .then(r => r.json()).then(d => setCategories(d.categories || [])).catch(() => {})
  }, [])

  const currentCategory = categories.find(c => c.id === form.categoryId)
  const handleUpload = async (file: File, field: 'image' | 'bannerImage') => {
    setUploading(field)
    const fd = new FormData(); fd.append('file', file)
    const res = await fetch('/api/admin/upload', { method: 'POST', headers: { Authorization: `Bearer ${auth()}` }, body: fd })
    const data = await res.json()
    setUploading(null)
    if (data.url) setForm(prev => ({ ...prev, [field]: data.url }))
  }

  const handleSave = async () => {
    if (!form.id.trim() || !form.name || !form.categoryId || !form.subcategoryId || !form.description || !form.image) {
      setError('产品ID、名称、分类、子分类、描述、主图为必填项'); return
    }
    setError('')
    setSaving(true)
    const body: any = { id: form.id.trim(), name: form.name, categoryId: form.categoryId, subcategoryId: form.subcategoryId, description: form.description, image: form.image, isActive: form.isActive, sortOrder: form.sortOrder }
    if (form.bannerImage) body.bannerImage = form.bannerImage
    const res = await fetch('/api/admin/products', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${auth()}` }, body: JSON.stringify(body) })
    const data = await res.json()
    setSaving(false)
    if (data.product) router.push('/admin/products')
    else setError(data.error || '保存失败')
  }

  return (
    <AdminLayout title="添加产品">
      <div className="max-w-3xl">
        <button onClick={() => router.push('/admin/products')} className="flex items-center gap-2 text-steel hover:text-ink mb-4"><ArrowLeft size={18} /> 返回产品列表</button>
        {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">{error}</div>}

        <div className="bg-panel rounded-md border border-line p-6">
          <h2 className="text-lg font-semibold mb-4">新建产品</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-ink mb-1">产品名称 *</label>
              <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="w-full px-4 py-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-signal" />
            </div>
            <div>
              <label className="block text-sm font-medium text-ink mb-1">产品ID（唯一，如 howo-tx-6x4）*</label>
              <input value={form.id} onChange={e => setForm({ ...form, id: e.target.value })} placeholder="howo-tx-6x4" className="w-full px-4 py-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-signal" />
            </div>
            <div>
              <label className="block text-sm font-medium text-ink mb-1">排序</label>
              <input type="number" value={form.sortOrder} onChange={e => setForm({ ...form, sortOrder: Number(e.target.value) })} className="w-full px-4 py-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-signal" />
            </div>
            <div>
              <label className="block text-sm font-medium text-ink mb-1">分类 *</label>
              <select value={form.categoryId} onChange={e => setForm({ ...form, categoryId: e.target.value, subcategoryId: '' })} className="w-full px-4 py-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-signal">
                <option value="">选择分类</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-ink mb-1">子分类 *</label>
              <select value={form.subcategoryId} onChange={e => setForm({ ...form, subcategoryId: e.target.value })} className="w-full px-4 py-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-signal">
                <option value="">选择子分类</option>
                {(currentCategory?.subcategories || []).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-ink mb-1">主图 *</label>
              <div className="flex gap-2">
                <input value={form.image} onChange={e => setForm({ ...form, image: e.target.value })} placeholder="/images/products/xxx.png" className="flex-1 px-4 py-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-signal" />
                <label className="flex items-center gap-1 px-3 py-2.5 bg-canvas rounded-lg cursor-pointer hover:bg-signal-soft text-sm"><Upload size={16} /> {uploading === 'image' ? '...' : '上传'}<input type="file" accept="image/*" className="hidden" onChange={e => e.target.files?.[0] && handleUpload(e.target.files[0], 'image')} /></label>
              </div>
              {form.image && <img src={form.image} className="mt-2 w-24 h-24 object-cover rounded border" alt="Preview" />}
            </div>
            <div>
              <label className="block text-sm font-medium text-ink mb-1">Banner图（可选）</label>
              <div className="flex gap-2">
                <input value={form.bannerImage} onChange={e => setForm({ ...form, bannerImage: e.target.value })} placeholder="/images/banners/xxx.png" className="flex-1 px-4 py-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-signal" />
                <label className="flex items-center gap-1 px-3 py-2.5 bg-canvas rounded-lg cursor-pointer hover:bg-signal-soft text-sm"><Upload size={16} /> {uploading === 'bannerImage' ? '...' : '上传'}<input type="file" accept="image/*" className="hidden" onChange={e => e.target.files?.[0] && handleUpload(e.target.files[0], 'bannerImage')} /></label>
              </div>
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-ink mb-1">描述 *</label>
              <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} rows={4} className="w-full px-4 py-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-signal" />
            </div>
            <div className="md:col-span-2">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={form.isActive} onChange={e => setForm({ ...form, isActive: e.target.checked })} className="rounded" />
                <span className="text-sm">保存后立即在前台启用</span>
              </label>
            </div>
          </div>
          <div className="flex justify-end mt-4">
            <button onClick={handleSave} disabled={saving} className="flex items-center gap-2 px-6 py-2.5 bg-signal text-panel rounded-lg hover:bg-signal-dark transition disabled:opacity-50">
              <Save size={18} /> {saving ? '保存中...' : '创建产品'}
            </button>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}