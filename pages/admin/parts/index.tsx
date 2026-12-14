import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import AdminLayout from '@/components/admin/AdminLayout'
import { Edit, Trash2, Plus, Search, Package } from 'lucide-react'

interface Part {
  id: string; name: string; partNumber: string; category: string
  description: string; image: string; isActive: boolean
}

const PART_CATEGORIES = ['engine', 'gearbox', 'axle', 'chassis', 'cabin-body', 'other']

const CATEGORY_LABELS: Record<string, string> = {
  engine: '发动机', gearbox: '变速箱', axle: '车桥', chassis: '底盘', 'cabin-body': '驾驶室与车身', other: '其他',
}

export default function PartsList() {
  const router = useRouter()
  const [parts, setParts] = useState<Part[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [error, setError] = useState('')

  const fetchParts = () => {
    setLoading(true)
    const token = localStorage.getItem('admin_token')
    const params = new URLSearchParams({ page: String(page), limit: '50', category, search })
    fetch(`/api/admin/parts?${params}`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json()).then(d => { setParts(d.parts || []); setTotalPages(d.totalPages || 1) })
      .catch(() => setError('加载失败'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchParts() }, [page, category])

  const handleSearch = () => { setPage(1); fetchParts() }

  const handleDelete = async (id: string) => {
    if (!confirm('确定归档此配件？归档后可在编辑页重新启用。')) return
    const token = localStorage.getItem('admin_token')
    await fetch(`/api/admin/parts/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
    fetchParts()
  }

  return (
    <AdminLayout title="配件管理">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-ink">配件管理</h1>
          <p className="text-sm text-steel mt-1">管理所有SINOTRUK配件信息</p>
        </div>
        <button onClick={() => router.push('/admin/parts/new')} className="flex items-center gap-2 px-4 py-2 bg-signal text-panel rounded-lg hover:bg-signal-dark transition">
          <Plus size={18} /> 添加配件
        </button>
      </div>

      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">{error}</div>}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="flex gap-2 flex-1">
          <input value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSearch()} placeholder="搜索名称或料号..." className="flex-1 px-4 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-signal" />
          <button onClick={handleSearch} className="px-4 py-2 bg-canvas rounded-lg hover:bg-signal-soft text-sm">
            <Search size={16} />
          </button>
        </div>
        <select value={category} onChange={e => { setCategory(e.target.value); setPage(1) }} className="px-4 py-2 border rounded-lg text-sm outline-none">
          <option value="all">全部分类</option>
          {PART_CATEGORIES.map(c => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="bg-panel rounded-md border border-line overflow-hidden">
        {loading ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead><tr className="border-b bg-panel"><th className="px-4 py-3 w-14" /><th className="px-4 py-3" /><th className="px-4 py-3" /><th className="px-4 py-3" /><th className="px-4 py-3" /><th className="px-4 py-3" /></tr></thead>
              <tbody>
                {[0,0,0,0,0].map((_, i) => (
                  <tr key={i} className="border-b animate-pulse">
                    <td className="px-4 py-3"><div className="h-12 w-12 rounded bg-canvas" /></td>
                    <td className="px-4 py-3"><div className="h-4 w-2/3 rounded bg-canvas" /></td>
                    <td className="px-4 py-3"><div className="h-4 w-28 rounded bg-canvas" /></td>
                    <td className="px-4 py-3"><div className="h-5 w-16 rounded-full bg-canvas" /></td>
                    <td className="px-4 py-3"><div className="h-5 w-14 rounded-full bg-canvas" /></td>
                    <td className="px-4 py-3"><div className="h-5 w-16 rounded bg-canvas" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : parts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Package size={40} className="text-steel" />
            <p className="mt-3 font-medium text-ink">暂无配件数据</p>
            <p className="mt-1 text-sm text-steel">添加您的第一个配件，开始管理配件目录。</p>
            <button onClick={() => router.push('/admin/parts/new')} className="mt-4 inline-flex items-center gap-2 rounded bg-signal px-4 py-2 text-sm font-medium text-panel hover:bg-signal-dark transition">
              <Plus size={16} /> 添加配件
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b bg-panel">
                  <th className="text-left px-4 py-3 text-sm font-medium text-steel">图片</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-steel">名称</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-steel">料号</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-steel">分类</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-steel">状态</th>
                  <th className="text-right px-4 py-3 text-sm font-medium text-steel">操作</th>
                </tr>
              </thead>
              <tbody>
                {parts.map(part => (
                  <tr key={part.id} className="border-b hover:bg-canvas">
                    <td className="px-4 py-3">
                      {part.image ? <img src={part.image} className="w-12 h-12 object-cover rounded" alt="" /> : <div className="w-12 h-12 bg-canvas rounded flex items-center justify-center text-steel text-xs">无图</div>}
                    </td>
                    <td className="px-4 py-3 text-sm font-medium">{part.name}</td>
                    <td className="px-4 py-3 text-sm text-steel font-mono">{part.partNumber}</td>
                    <td className="px-4 py-3 text-sm">
                      <span className="px-2 py-0.5 bg-canvas rounded-full text-xs">{CATEGORY_LABELS[part.category] || part.category}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs ${part.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                        {part.isActive ? '启用' : '禁用'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <button onClick={() => router.push(`/admin/parts/${part.id}`)} className="p-1.5 text-steel hover:bg-canvas hover:text-signal rounded"><Edit size={16} /></button>
                        <button onClick={() => handleDelete(part.id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded"><Trash2 size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2 mt-4">
          {Array.from({ length: totalPages }, (_, i) => (
            <button key={i} onClick={() => setPage(i + 1)} className={`px-3 py-1 rounded text-sm ${page === i + 1 ? 'bg-signal text-panel' : 'bg-canvas hover:bg-signal-soft'}`}>
              {i + 1}
            </button>
          ))}
        </div>
      )}
    </AdminLayout>
  )
}
