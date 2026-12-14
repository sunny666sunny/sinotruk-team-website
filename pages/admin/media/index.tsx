import { useState, useEffect } from 'react'
import AdminLayout from '@/components/admin/AdminLayout'
import { Upload, Copy, Check, Image } from 'lucide-react'

interface Media { id: string; url: string; path: string; originalName: string; mimeType: string; size: number }

const auth = () => localStorage.getItem('admin_token') || ''

export default function MediaAdmin() {
  const [media, setMedia] = useState<Media[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState<string | null>(null)

  const fetchMedia = () => {
    setLoading(true)
    fetch('/api/admin/media', { headers: { Authorization: `Bearer ${auth()}` } })
      .then(r => r.json()).then(d => setMedia(d.media || [])).catch(() => setError('加载失败'))
      .finally(() => setLoading(false))
  }
  useEffect(() => { fetchMedia() }, [])

  const handleUpload = async (file: File) => {
    setUploading(true); setError('')
    const fd = new FormData(); fd.append('file', file)
    try {
      const res = await fetch('/api/admin/media', { method: 'POST', headers: { Authorization: `Bearer ${auth()}` }, body: fd })
      const data = await res.json()
      if (data.error) { setError(data.error); return }
      fetchMedia()
    } catch { setError('上传失败') }
    finally { setUploading(false) }
  }

  const copyUrl = async (item: Media) => {
    try { await navigator.clipboard.writeText(item.path); setCopied(item.id); setTimeout(() => setCopied(null), 1200) } catch { /* ignore */ }
  }

  return (
    <AdminLayout title="媒体库">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-ink">媒体库</h1>
          <p className="text-sm text-steel mt-1">管理上传的图片素材</p>
        </div>
        <label className="flex items-center gap-2 px-4 py-2 bg-signal text-panel rounded-lg hover:bg-signal-dark transition cursor-pointer">
          <Upload size={18} /> {uploading ? '上传中...' : '上传图片'}
          <input type="file" accept="image/*" className="hidden" onChange={e => e.target.files?.[0] && handleUpload(e.target.files[0])} />
        </label>
      </div>

      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">{error}</div>}

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 animate-pulse">
          {Array(6).fill(0).map((_, i) => (
            <div key={i} className="bg-panel rounded-md border border-line overflow-hidden">
              <div className="aspect-square bg-canvas" />
              <div className="p-2.5"><div className="h-3 w-24 rounded bg-canvas" /><div className="mt-2 h-3 w-16 rounded bg-canvas" /></div>
            </div>
          ))}
        </div>
      ) : media.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center bg-panel rounded-md border border-line">
          <Image size={40} className="text-steel" />
          <p className="mt-3 font-medium text-ink">暂无媒体文件</p>
          <p className="mt-1 text-sm text-steel">上传图片素材，供产品、配件与新闻页面使用。</p>
          <label className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded bg-signal px-4 py-2 text-sm font-medium text-panel hover:bg-signal-dark transition">
            <Upload size={16} /> 上传图片
            <input type="file" accept="image/*" className="hidden" onChange={e => e.target.files?.[0] && handleUpload(e.target.files[0])} />
          </label>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {media.map(item => (
            <div key={item.id} className="group bg-panel rounded-md border border-line overflow-hidden">
              <div className="aspect-square bg-canvas overflow-hidden">
                <img src={item.path} alt={item.originalName} className="w-full h-full object-cover" />
              </div>
              <div className="p-2.5">
                <p className="text-xs text-steel truncate" title={item.originalName}>{item.originalName}</p>
                <div className="flex items-center justify-between mt-1.5">
                  <span className="text-[11px] text-steel">{item.mimeType}</span>
                  <button onClick={() => copyUrl(item)} className="flex items-center gap-1 text-[11px] text-signal hover:underline">
                    {copied === item.id ? <Check size={12} /> : <Copy size={12} />} {copied === item.id ? '已复制' : '复制'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  )
}