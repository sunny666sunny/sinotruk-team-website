import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import AdminLayout from '@/components/admin/AdminLayout'
import { Save, ArrowLeft, Upload, Plus, Trash2, ChevronUp, ChevronDown } from 'lucide-react'
import { blockTypes, emptyBlock, parsePageContent, serializePageContent, blockTypeLabels, type BlockType, type ContentBlock } from '@/lib/content/page-blocks'

interface PageForm {
  id: string
  title: string
  status: string
  blocks: ContentBlock[]
  seoTitle: string
  seoDescription: string
  seoKeywords: string
  canonical: string
  ogTitle: string
  ogDescription: string
  ogImage: string
  noindex: boolean
}

const initial: PageForm = { id: '', title: '', status: 'draft', blocks: [], seoTitle: '', seoDescription: '', seoKeywords: '', canonical: '', ogTitle: '', ogDescription: '', ogImage: '', noindex: false }
const auth = () => localStorage.getItem('admin_token') || ''

function ImageInput({ value, onChange, compact }: { value: string; onChange: (value: string) => void; compact?: boolean }) {
  const [uploading, setUploading] = useState(false)
  const handleUpload = async (file: File) => {
    setUploading(true)
    const fd = new FormData(); fd.append('file', file)
    const res = await fetch('/api/admin/upload', { method: 'POST', headers: { Authorization: `Bearer ${auth()}` }, body: fd })
    const data = await res.json()
    setUploading(false)
    if (data.url) onChange(data.url)
  }
  return <div className="flex gap-2">
    <input value={value} onChange={e => onChange(e.target.value)} placeholder="/images/..." className={`w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-signal/30 ${compact ? 'py-1.5' : ''}`} />
    <label className={`flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-canvas px-3 text-sm hover:bg-signal-soft ${compact ? 'py-1.5' : ''}`}><Upload size={14} /> {uploading ? '...' : '上传'}<input type="file" accept="image/*" className="hidden" onChange={e => e.target.files?.[0] && handleUpload(e.target.files[0])} /></label>
  </div>
}

const inputClass = 'w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-signal/30'
const labelClass = 'mb-1 block text-xs font-medium text-steel'

export default function PageEdit() {
  const router = useRouter()
  const { id } = router.query
  const pageId = Array.isArray(id) ? id[0] : id
  const isNew = !pageId || pageId === 'new'
  const [form, setForm] = useState<PageForm>(initial)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isNew && pageId) {
      setLoading(true)
      fetch(`/api/admin/pages/${encodeURIComponent(pageId)}`, { headers: { Authorization: `Bearer ${auth()}` } })
        .then(r => r.json()).then(p => {
          const page = p.page || p
          setForm({
            id: page.id || '', title: page.title || '', status: page.status || 'draft',
            blocks: parsePageContent(page.content || '{}'),
            seoTitle: page.seoTitle || '', seoDescription: page.seoDescription || '',
            seoKeywords: page.seoKeywords || '', canonical: page.canonical || '',
            ogTitle: page.ogTitle || '', ogDescription: page.ogDescription || '',
            ogImage: page.ogImage || '', noindex: !!page.noindex,
          })
        }).catch(() => setError('加载页面失败'))
        .finally(() => setLoading(false))
    }
  }, [pageId, isNew])

  const setBlock = (index: number, patch: Partial<ContentBlock>) =>
    setForm(prev => ({ ...prev, blocks: prev.blocks.map((block, i) => i === index ? { ...block, ...patch } as ContentBlock : block) }))
  const moveBlock = (index: number, dir: -1 | 1) =>
    setForm(prev => {
      const target = index + dir
      if (target < 0 || target >= prev.blocks.length) return prev
      const blocks = [...prev.blocks]; [blocks[index], blocks[target]] = [blocks[target], blocks[index]]
      return { ...prev, blocks }
    })
  const removeBlock = (index: number) => setForm(prev => ({ ...prev, blocks: prev.blocks.filter((_, i) => i !== index) }))
  const addBlock = (type: BlockType) => setForm(prev => ({ ...prev, blocks: [...prev.blocks, emptyBlock(type)] }))

  const handleSave = async () => {
    if (!form.title) { setError('标题为必填项'); return }
    if (isNew && !form.id) { setError('页面 ID 为必填项'); return }
    setError('')
    setSaving(true)
    const body: Record<string, unknown> = {
      title: form.title, status: form.status,
      content: serializePageContent(form.blocks),
      seoTitle: form.seoTitle || null, seoDescription: form.seoDescription || null,
      seoKeywords: form.seoKeywords || null, canonical: form.canonical || null,
      ogTitle: form.ogTitle || null, ogDescription: form.ogDescription || null,
      ogImage: form.ogImage || null, noindex: form.noindex,
    }
    if (isNew) body.id = form.id
    const url = isNew ? '/api/admin/pages' : `/api/admin/pages/${encodeURIComponent(pageId)}`
    const res = await fetch(url, { method: isNew ? 'POST' : 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${auth()}` }, body: JSON.stringify(body) })
    const data = await res.json()
    setSaving(false)
    if (data.page) router.push('/admin/pages')
    else setError(data.error || '保存失败')
  }

  if (loading) {
    return <AdminLayout title="编辑页面"><div className="flex items-center justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-signal" /></div></AdminLayout>
  }

  return (
    <AdminLayout title={isNew ? '添加页面' : '编辑页面'}>
      <div className="mx-auto max-w-4xl">
        <button onClick={() => router.push('/admin/pages')} className="mb-4 flex items-center gap-2 text-steel hover:text-ink"><ArrowLeft size={18} /> 返回页面列表</button>
        {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

        <div className="space-y-6">
          <div className="rounded-md border border-line bg-panel p-6">
            <h2 className="mb-4 text-lg font-semibold">基本信息</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label className={labelClass}>页面 ID（URL 路径）*</label>
                {isNew
                  ? <input value={form.id} onChange={e => setForm({ ...form, id: e.target.value.trim() })} placeholder="如: global-network" className={inputClass} />
                  : <div className="flex h-[38px] items-center rounded-lg border border-line bg-canvas px-3 font-mono text-sm text-steel">/{form.id}</div>}
              </div>
              <div>
                <label className={labelClass}>标题 *</label>
                <input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>状态</label>
                <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })} className={inputClass}>
                  <option value="draft">草稿</option>
                  <option value="published">已发布</option>
                </select>
              </div>
            </div>
          </div>

          <div className="rounded-md border border-line bg-panel p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">内容区块 <span className="ml-1 text-sm font-normal text-steel">({form.blocks.length})</span></h2>
              <div className="flex flex-wrap gap-1.5">
                {blockTypes.map(type => (
                  <button key={type} onClick={() => addBlock(type)} className="flex items-center gap-1 rounded-lg bg-canvas px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-signal-soft hover:text-signal"><Plus size={13} /> {blockTypeLabels[type]}</button>
                ))}
              </div>
            </div>

            {form.blocks.length === 0 && (
              <div className="rounded-lg border border-dashed border-line py-10 text-center text-sm text-steel">还没有内容区块，点击上方按钮添加。建议以「首屏横幅」开头，正文用标题 / 段落 / 列表组合。</div>
            )}

            <div className="space-y-3">
              {form.blocks.map((block, i) => (
                <div key={i} className="rounded-lg border border-line bg-canvas/40">
                  <div className="flex items-center justify-between border-b border-line px-4 py-2">
                    <span className="flex items-center gap-2 text-sm font-semibold"><span className="flex h-5 w-5 items-center justify-center rounded bg-signal text-xs text-white">{i + 1}</span>{blockTypeLabels[block.type]}</span>
                    <div className="flex items-center gap-1">
                      <button onClick={() => moveBlock(i, -1)} disabled={i === 0} className="rounded p-1 text-steel hover:bg-canvas disabled:opacity-30"><ChevronUp size={16} /></button>
                      <button onClick={() => moveBlock(i, 1)} disabled={i === form.blocks.length - 1} className="rounded p-1 text-steel hover:bg-canvas disabled:opacity-30"><ChevronDown size={16} /></button>
                      <button onClick={() => removeBlock(i)} className="rounded p-1 text-red-600 hover:bg-red-50"><Trash2 size={16} /></button>
                    </div>
                  </div>
                  <div className="space-y-3 px-4 py-3">
                    {block.type === 'hero' && (<>
                      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                        <div><label className={labelClass}>眉题（Eyebrow）</label><input value={block.eyebrow} onChange={e => setBlock(i, { eyebrow: e.target.value })} placeholder="如: Global Network" className={inputClass} /></div>
                        <div><label className={labelClass}>主标题 *</label><input value={block.title} onChange={e => setBlock(i, { title: e.target.value })} className={inputClass} /></div>
                      </div>
                      <div><label className={labelClass}>描述</label><textarea value={block.description} onChange={e => setBlock(i, { description: e.target.value })} rows={2} className={inputClass} /></div>
                      <div><label className={labelClass}>背景图</label><ImageInput value={block.image || ''} onChange={value => setBlock(i, { image: value })} /></div>
                    </>)}
                    {block.type === 'heading' && <div><label className={labelClass}>标题文字 *</label><input value={block.text} onChange={e => setBlock(i, { text: e.target.value })} className={inputClass} /></div>}
                    {block.type === 'paragraph' && <div><label className={labelClass}>段落内容 *</label><textarea value={block.text} onChange={e => setBlock(i, { text: e.target.value })} rows={4} className={inputClass} /></div>}
                    {block.type === 'list' && <div><label className={labelClass}>列表项（每行一项）</label><textarea value={block.items.join('\n')} onChange={e => setBlock(i, { items: e.target.value.split('\n').map(s => s.trim()).filter(Boolean) })} rows={4} className={inputClass} /></div>}
                    {block.type === 'image' && (<>
                      <div><label className={labelClass}>图片</label><ImageInput value={block.src} onChange={value => setBlock(i, { src: value })} /></div>
                      <div><label className={labelClass}>替代文本（Alt）</label><input value={block.alt} onChange={e => setBlock(i, { alt: e.target.value })} className={inputClass} /></div>
                      <div><label className={labelClass}>图注</label><input value={block.caption || ''} onChange={e => setBlock(i, { caption: e.target.value })} className={inputClass} /></div>
                    </>)}
                    {block.type === 'imageGrid' && block.images.map((img, j) => (
                      <div key={j} className="rounded-lg border border-line p-3">
                        <label className={labelClass}>图片 {j + 1}</label>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr]">
                          <ImageInput compact value={img.src} onChange={value => setBlock(i, { images: block.images.map((m, k) => k === j ? { ...m, src: value } : m) })} />
                          <input value={img.alt} onChange={e => setBlock(i, { images: block.images.map((m, k) => k === j ? { ...m, alt: e.target.value } : m) })} placeholder="替代文本" className={inputClass} />
                        </div>
                      </div>
                    ))}
                    {block.type === 'cta' && (<>
                      <div><label className={labelClass}>标题 *</label><input value={block.title} onChange={e => setBlock(i, { title: e.target.value })} className={inputClass} /></div>
                      <div><label className={labelClass}>说明文字</label><textarea value={block.text} onChange={e => setBlock(i, { text: e.target.value })} rows={2} className={inputClass} /></div>
                      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                        <div><label className={labelClass}>按钮文字</label><input value={block.buttonText} onChange={e => setBlock(i, { buttonText: e.target.value })} className={inputClass} /></div>
                        <div><label className={labelClass}>按钮链接</label><input value={block.buttonHref} onChange={e => setBlock(i, { buttonHref: e.target.value })} placeholder="/contact" className={inputClass} /></div>
                      </div>
                    </>)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-md border border-line bg-panel p-6">
            <h2 className="mb-4 text-lg font-semibold">SEO</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div><label className={labelClass}>SEO 标题（留空则用「标题 | SINOTRUK TEAM」）</label><input value={form.seoTitle} onChange={e => setForm({ ...form, seoTitle: e.target.value })} className={inputClass} /></div>
              <div><label className={labelClass}>SEO 描述</label><textarea value={form.seoDescription} onChange={e => setForm({ ...form, seoDescription: e.target.value })} rows={2} className={inputClass} /></div>
              <div><label className={labelClass}>关键词</label><input value={form.seoKeywords} onChange={e => setForm({ ...form, seoKeywords: e.target.value })} className={inputClass} /></div>
              <div><label className={labelClass}>Canonical URL</label><input value={form.canonical} onChange={e => setForm({ ...form, canonical: e.target.value })} placeholder="https://example.com/about" className={inputClass} /></div>
              <div><label className={labelClass}>og:title</label><input value={form.ogTitle} onChange={e => setForm({ ...form, ogTitle: e.target.value })} className={inputClass} /></div>
              <div><label className={labelClass}>og:description</label><input value={form.ogDescription} onChange={e => setForm({ ...form, ogDescription: e.target.value })} className={inputClass} /></div>
              <div className="md:col-span-2"><label className={labelClass}>og:image</label><ImageInput value={form.ogImage} onChange={value => setForm({ ...form, ogImage: value })} /></div>
            </div>
            <label className="mt-4 flex items-center gap-2 text-sm"><input type="checkbox" checked={form.noindex} onChange={e => setForm({ ...form, noindex: e.target.checked })} className="rounded" /> 禁止搜索引擎索引（noindex）</label>
          </div>

          <div className="flex justify-end gap-2">
            <button onClick={() => router.push('/admin/pages')} className="rounded-lg px-6 py-2.5 text-sm text-steel hover:bg-canvas">取消</button>
            <button onClick={handleSave} disabled={saving} className="flex items-center gap-2 rounded-lg bg-signal px-6 py-2.5 text-white transition hover:bg-signal-dark disabled:opacity-50">
              <Save size={18} /> {saving ? '保存中...' : '保存页面'}
            </button>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}
