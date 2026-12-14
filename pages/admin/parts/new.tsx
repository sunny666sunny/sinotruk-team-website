import { useState } from 'react'
import { useRouter } from 'next/router'
import AdminLayout from '@/components/admin/AdminLayout'
import { Save, ArrowLeft, Upload } from 'lucide-react'

const PART_CATEGORIES = ['engine', 'gearbox', 'axle', 'chassis', 'cabin-body', 'other']
const CATEGORY_LABELS: Record<string, string> = { engine: '发动机', gearbox: '变速箱', axle: '车桥', chassis: '底盘', 'cabin-body': '驾驶室与车身', other: '其他' }

const auth = () => localStorage.getItem('admin_token') || ''

export default function NewPart() {
  const router = useRouter()
  const [form, setForm] = useState({ name: '', partNumber: '', category: '', description: '', image: '', isActive: true, sortOrder: 0 })
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  const handleUpload = async (file: File) => {
    setUploading(true)
    const fd = new FormData(); fd.append('file', file)
    const res = await fetch('/api/admin/upload', { method: 'POST', headers: { Authorization: `Bearer ${auth()}` }, body: fd })
    const data = await res.json()
    setUploading(false)
    if (data.url) setForm(prev => ({ ...prev, image: data.url }))
  }

  const handleSave = async () => {
    if (!form.name || !form.partNumber || !form.category || !form.description || !form.image) {
      setError('名称、料号、分类、描述、图片为必填项'); return
    }
    setError('')
    setSaving(true)
    const body = { ...form }
    const res = await fetch('/api/admin/parts', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${auth()}` }, body: JSON.stringify(body) })
    const data = await res.json()
    setSaving(false)
    if (data.part) router.push('/admin/parts')
    else setError(data.error || '保存失败')
  }

  return (
    <AdminLayout title="添加配件">
      <div className="max-w-3xl">
        <button onClick={() => router.push('/admin/parts')} className="flex items-center gap-2 text-steel hover:text-ink mb-4"><ArrowLeft size={18} /> 返回配件列表</button>
        {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">{error}</div>}

        <div className="bg-panel rounded-md border border-line p-6">
          <h2 className="text-lg font-semibold mb-4">新建配件</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-ink mb-1">配件名称 *</label>
              <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="HOWO TX Engine Cylinder Head" className="w-full px-4 py-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-signal" />
            </div>
            <div>
              <label className="block text-sm font-medium text-ink mb-1">料号 *</label>
              <input value={form.partNumber} onChange={e => setForm({ ...form, partNumber: e.target.value })} placeholder="WG9725590100" className="w-full px-4 py-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-signal" />
            </div>
            <div>
              <label className="block text-sm font-medium text-ink mb-1">分类 *</label>
              <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="w-full px-4 py-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-signal">
                <option value="">选择分类</option>
                {PART_CATEGORIES.map(c => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-ink mb-1">排序</label>
              <input type="number" value={form.sortOrder} onChange={e => setForm({ ...form, sortOrder: Number(e.target.value) })} className="w-full px-4 py-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-signal" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-ink mb-1">图片 *</label>
              <div className="flex gap-2">
                <input value={form.image} onChange={e => setForm({ ...form, image: e.target.value })} placeholder="/images/parts/xxx.webp" className="flex-1 px-4 py-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-signal" />
                <label className="flex items-center gap-1 px-3 py-2.5 bg-canvas rounded-lg cursor-pointer hover:bg-signal-soft text-sm"><Upload size={16} /> {uploading ? '...' : '上传'}<input type="file" accept="image/*" className="hidden" onChange={e => e.target.files?.[0] && handleUpload(e.target.files[0])} /></label>
              </div>
              {form.image && <img src={form.image} className="mt-2 w-24 h-24 object-cover rounded border" alt="Preview" />}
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
              <Save size={18} /> {saving ? '保存中...' : '创建配件'}
            </button>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}