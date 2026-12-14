import { useState, useEffect, Fragment } from 'react'
import AdminLayout from '@/components/admin/AdminLayout'
import { Plus, ChevronDown, ChevronRight, Trash2, Check, X, Layers, Search } from 'lucide-react'

interface Category { id: string; name: string; description?: string | null; sortOrder: number; subcategories: { id: string; name: string; sortOrder: number }[] }

const auth = () => localStorage.getItem('admin_token') || ''
const headers = (method = 'GET', body?: unknown) => ({ method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${auth()}` }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) })

export default function CategoriesAdmin() {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [createForm, setCreateForm] = useState({ id: '', name: '', sortOrder: 0 })
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  // 行内编辑
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [newSub, setNewSub] = useState<Record<string, string>>({})

  const fetchCategories = () => {
    setLoading(true)
    fetch('/api/admin/categories', { headers: { Authorization: `Bearer ${auth()}` } })
      .then(r => r.json()).then(d => setCategories(d.categories || [])).catch(() => setError('加载失败'))
      .finally(() => setLoading(false))
  }
  useEffect(() => { fetchCategories() }, [])

  const create = async () => {
    if (!createForm.id.trim() || !createForm.name.trim()) { setError('请填写分类ID和名称'); return }
    setError('')
    try {
      const res = await fetch('/api/admin/categories', headers('POST', createForm))
      const data = await res.json()
      if (data.error) { setError(data.error); return }
      setShowCreate(false); setCreateForm({ id: '', name: '', sortOrder: 0 }); fetchCategories()
    } catch { setError('创建失败') }
  }

  const saveCategory = async (id: string) => {
    if (!editName.trim()) return
    setError('')
    await fetch(`/api/admin/categories/${id}`, headers('PUT', { name: editName.trim() }))
    setEditingId(null); fetchCategories()
  }

  const removeSub = async (category: Category, subId: string) => {
    setError('')
    const remaining = category.subcategories.filter(s => s.id !== subId).map(s => ({ id: s.id, name: s.name, sortOrder: s.sortOrder }))
    const res = await fetch(`/api/admin/categories/${category.id}`, headers('PUT', { subcategories: remaining }))
    const data = await res.json()
    if (data.error) { setError(data.error); return }
    fetchCategories()
  }

  const addSub = async (category: Category) => {
    const name = (newSub[category.id] || '').trim()
    if (!name) return
    setError('')
    const current = category.subcategories.map(s => ({ id: s.id, name: s.name, sortOrder: s.sortOrder }))
    const res = await fetch(`/api/admin/categories/${category.id}`, headers('PUT', { subcategories: [...current, { name, sortOrder: current.length }] }))
    const data = await res.json()
    if (data.error) { setError(data.error); return }
    setNewSub(prev => ({ ...prev, [category.id]: '' })); fetchCategories()
  }

  const remove = async (id: string) => {
    if (!confirm('确定删除该分类？有关联产品时将无法删除。')) return
    setError('')
    const res = await fetch(`/api/admin/categories/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${auth()}` } })
    const data = await res.json()
    if (data.error) { setError(data.error); return }
    fetchCategories()
  }

  return (
    <AdminLayout title="分类管理">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-ink">分类管理</h1>
          <p className="text-sm text-steel mt-1">管理产品分类与子分类</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="flex items-center gap-2 px-4 py-2 bg-signal text-panel rounded-lg hover:bg-signal-dark transition">
          <Plus size={18} /> 添加分类
        </button>
      </div>

      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">{error}</div>}

      {showCreate && (
        <div className="bg-panel rounded-xl p-6 shadow-sm mb-6">
          <h2 className="text-lg font-semibold mb-4">新建分类</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-ink mb-1">分类ID *</label>
              <input value={createForm.id} onChange={e => setCreateForm({ ...createForm, id: e.target.value })} placeholder="如: heavy-truck" className="w-full px-4 py-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-signal" />
            </div>
            <div>
              <label className="block text-sm font-medium text-ink mb-1">名称 *</label>
              <input value={createForm.name} onChange={e => setCreateForm({ ...createForm, name: e.target.value })} placeholder="如: Heavy Truck" className="w-full px-4 py-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-signal" />
            </div>
            <div>
              <label className="block text-sm font-medium text-ink mb-1">排序</label>
              <input type="number" value={createForm.sortOrder} onChange={e => setCreateForm({ ...createForm, sortOrder: Number(e.target.value) })} className="w-full px-4 py-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-signal" />
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <button onClick={() => setShowCreate(false)} className="px-4 py-2 border rounded-lg text-sm">取消</button>
            <button onClick={create} className="px-4 py-2 bg-signal text-panel rounded-lg text-sm">创建</button>
          </div>
        </div>
      )}

      <div className="bg-panel rounded-md border border-line overflow-hidden">
        {loading ? (
          <div className="p-4 animate-pulse space-y-2">
            {[0,0,0,0].map((_, i) => <div key={i} className="h-14 rounded bg-canvas" />)}
          </div>
        ) : categories.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Layers size={40} className="text-steel" />
            <p className="mt-3 font-medium text-ink">暂无分类数据</p>
            <p className="mt-1 text-sm text-steel">创建分类以组织产品目录。</p>
            <button onClick={() => setShowCreate(true)} className="mt-4 inline-flex items-center gap-2 rounded bg-signal px-4 py-2 text-sm font-medium text-panel hover:bg-signal-dark transition">
              <Plus size={16} /> 添加分类
            </button>
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b bg-panel text-left text-sm font-medium text-steel">
                <th className="px-4 py-3 w-10"></th>
                <th className="px-4 py-3">名称</th>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">子分类</th>
                <th className="px-4 py-3 text-right">操作</th>
              </tr>
            </thead>
            <tbody>
              {categories.map(c => {
                const isOpen = expanded[c.id]
                return (
                  <Fragment key={c.id}>
                  <tr className="border-b hover:bg-canvas align-top">
                    <td className="px-4 py-3">
                      <button onClick={() => setExpanded(prev => ({ ...prev, [c.id]: !isOpen }))} className="text-steel hover:text-steel">
                        {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      {editingId === c.id ? (
                        <div className="flex items-center gap-2">
                          <input value={editName} onChange={e => setEditName(e.target.value)} className="px-3 py-1.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-signal" />
                          <button onClick={() => saveCategory(c.id)} className="p-1 text-green-600 hover:bg-green-50 rounded"><Check size={16} /></button>
                          <button onClick={() => setEditingId(null)} className="p-1 text-steel hover:bg-canvas rounded"><X size={16} /></button>
                        </div>
                      ) : (
                        <span className="text-sm font-medium text-ink">{c.name}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-steel font-mono">{c.id}</td>
                    <td className="px-4 py-3 text-sm text-steel">{c.subcategories.length} 个</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <button onClick={() => { setEditingId(c.id); setEditName(c.name) }} className="px-3 py-1.5 text-sm border rounded-lg hover:bg-canvas">编辑</button>
                        <button onClick={() => remove(c.id)} className="px-3 py-1.5 text-sm text-red-600 border rounded-lg hover:bg-red-50">删除</button>
                      </div>
                    </td>
                  </tr>
                    {isOpen && (
                      <tr key={`${c.id}-subs`} className="bg-panel/50">
                        <td colSpan={5} className="px-10 py-3">
                          <div className="flex flex-wrap gap-2 mb-3">
                            {c.subcategories.length === 0 && <span className="text-sm text-steel">暂无子分类</span>}
                            {c.subcategories.map(s => (
                              <div key={s.id} className="flex items-center gap-1.5 bg-panel border rounded-lg px-3 py-1.5 text-sm">
                                <span className="font-mono text-xs text-steel mr-1">{s.id.split(':').slice(1).join(':') || s.id}</span>
                                {s.name}
                                <button onClick={() => removeSub(c, s.id)} className="text-red-500 hover:bg-red-50 rounded"><Trash2 size={14} /></button>
                              </div>
                            ))}
                          </div>
                          <div className="flex items-center gap-2 max-w-sm">
                            <div className="relative flex-1">
                              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-steel" />
                              <input value={newSub[c.id] || ''} onChange={e => setNewSub(prev => ({ ...prev, [c.id]: e.target.value }))} onKeyDown={e => e.key === 'Enter' && addSub(c)} placeholder="新子分类名称" className="w-full pl-8 pr-3 py-1.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-signal" />
                            </div>
                            <button onClick={() => addSub(c)} className="flex items-center gap-1 px-3 py-1.5 text-sm bg-signal text-panel rounded-lg hover:bg-signal-dark"><Plus size={14} /> 添加</button>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}
            </tbody>
          </table>
        )}
      </div>
    </AdminLayout>
  )
}