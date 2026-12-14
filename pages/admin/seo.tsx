import { useCallback, useEffect, useState } from 'react'
import AdminLayout from '@/components/admin/AdminLayout'
import { Plus, Edit3, Trash2, ExternalLink, Save, Globe, CheckCircle2, AlertTriangle, XCircle, RefreshCw } from 'lucide-react'

type Entry = { path: string; source: 'page' | 'news' | 'category' | 'product' | 'part' | 'seo-meta'; title: string; description: string; keywords: string; metaPath?: string; linkTo?: string; editable: boolean; status: 'ok' | 'partial' | 'missing' | 'auto'; issues: string[] }
type Summary = { total: number; ok: number; partial: number; missing: number; auto: number; issueCount: number; duplicateTitles: number }
type Overview = { entries: Entry[]; summary: Summary }
type EditorForm = { path: string; title: string; description: string; keywords: string; canonical: string; ogTitle: string; ogDescription: string; ogImage: string }

const SOURCE_LABEL: Record<Entry['source'], string> = { page: '静态页', news: '新闻', category: '产品分类', product: '产品', part: '配件', 'seo-meta': '自定义路径' }
const STATUS_META: Record<Entry['status'], { label: string; cls: string }> = {
  ok: { label: '正常', cls: 'bg-emerald-50 text-emerald-700' },
  partial: { label: '部分配置', cls: 'bg-amber-50 text-amber-700' },
  missing: { label: '未配置', cls: 'bg-red-50 text-red-700' },
  auto: { label: '自动生成', cls: 'bg-slate-100 text-steel' },
}
const EMPTY_EDITOR: EditorForm = { path: '', title: '', description: '', keywords: '', canonical: '', ogTitle: '', ogDescription: '', ogImage: '' }
const inputCls = 'w-full rounded-lg border border-line px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-signal/30'
const labelCls = 'mb-1 block text-sm font-medium text-ink'
const auth = () => localStorage.getItem('admin_token') || ''

const TABS = [
  { key: 'overview', label: '页面 SEO' },
  { key: 'audit', label: 'SEO 检查' },
  { key: 'submit', label: '站点提交' },
  { key: 'global', label: '全局设置' },
]

export default function SeoPage() {
  const [tab, setTab] = useState('overview')
  const [data, setData] = useState<Overview | null>(null)
  const [health, setHealth] = useState<any>(null)
  const [config, setConfig] = useState<Record<string, string> | null>(null)
  const [search, setSearch] = useState('')
  const [sourceFilter, setSourceFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [editing, setEditing] = useState<EditorForm | null>(null)
  const [showAdd, setShowAdd] = useState(false)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const loadOverview = useCallback(() => {
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    if (sourceFilter) params.set('source', sourceFilter)
    if (statusFilter) params.set('status', statusFilter)
    fetch(`/api/admin/seo/overview?${params}`, { headers: { Authorization: `Bearer ${auth()}` } })
      .then((r) => r.json()).then(setData).catch(() => setMessage('加载失败'))
  }, [search, sourceFilter, statusFilter])
  useEffect(() => { loadOverview() }, [loadOverview])

  useEffect(() => {
    fetch('/api/admin/seo/health', { headers: { Authorization: `Bearer ${auth()}` } }).then((r) => r.json()).then(setHealth).catch(() => undefined)
    fetch('/api/admin/seo/config', { headers: { Authorization: `Bearer ${auth()}` } }).then((r) => r.json()).then((d) => setConfig(d.config || {})).catch(() => undefined)
  }, [])

  const startEdit = (entry: Entry) => {
    if (!entry.editable) return
    setEditing({
      path: entry.metaPath || entry.path,
      title: entry.title || '',
      description: entry.description || '',
      keywords: entry.keywords || '',
      canonical: '',
      ogTitle: '',
      ogDescription: '',
      ogImage: '',
    })
    setShowAdd(false)
  }

  const saveMeta = async (form: EditorForm, create: boolean) => {
    setBusy(true); setMessage('')
    const body = { path: form.path, title: form.title, description: form.description, ...(form.keywords ? { keywords: form.keywords } : {}), ...(form.canonical ? { canonical: form.canonical } : {}), ...(form.ogTitle ? { ogTitle: form.ogTitle } : {}), ...(form.ogDescription ? { ogDescription: form.ogDescription } : {}), ...(form.ogImage ? { ogImage: form.ogImage } : {}) }
    const r = await fetch('/api/admin/seo-meta', { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${auth()}` }, body: JSON.stringify(body) })
    const d = await r.json()
    setBusy(false)
    if (!r.ok) return setMessage(d.error || '保存失败')
    setMessage(create ? '已新增页面 SEO 配置' : '已保存')
    setEditing(null); setShowAdd(false); loadOverview()
  }

  const removeMeta = async (path: string) => {
    if (!confirm(`确定删除 ${path} 的 SEO 配置？删除后该页面回退为默认生成。`)) return
    const r = await fetch(`/api/admin/seo-meta?path=${encodeURIComponent(path)}`, { method: 'DELETE', headers: { Authorization: `Bearer ${auth()}` } })
    const d = await r.json()
    setMessage(r.ok ? '已删除' : d.error || '删除失败')
    loadOverview()
  }

  const submit = async (providers: string[]) => {
    setBusy(true); setMessage('正在提交…')
    const r = await fetch('/api/admin/seo/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${auth()}` }, body: JSON.stringify({ providers }) })
    const d = await r.json()
    setBusy(false); setMessage(r.ok ? '提交完成。' : d.error || '提交失败')
    fetch('/api/admin/seo/health', { headers: { Authorization: `Bearer ${auth()}` } }).then((res) => res.json()).then(setHealth)
  }

  const saveConfig = async () => {
    if (!config) return
    setBusy(true); setMessage('')
    const payload = {
      siteName: config.siteName,
      siteUrl: config.siteUrl,
      defaultShareImage: config.defaultShareImage,
      defaultLocale: config.defaultLocale,
    }
    const r = await fetch('/api/admin/seo/config', { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${auth()}` }, body: JSON.stringify(payload) })
    const d = await r.json()
    setBusy(false)
    setMessage(r.ok ? '全局设置已保存' : d.error || '保存失败')
    if (r.ok) setConfig(d.config)
  }

  const issuesList = (data?.entries || []).filter((entry) => entry.issues.length > 0 && entry.status !== 'auto')

  return (
    <AdminLayout title="SEO 优化">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">SEO 优化</h1>
          <p className="mt-1 text-sm text-steel">管理页面级 SEO 元数据、健康检查与站点提交</p>
        </div>
        <button onClick={() => { setShowAdd(!showAdd); setEditing(null) }} className="flex items-center gap-2 rounded-lg bg-signal px-4 py-2 text-sm font-semibold text-panel transition hover:bg-signal-dark">
          <Plus size={18} /> 添加自定义路径
        </button>
      </div>

      {message && <div className="mt-4 flex items-center justify-between rounded-lg border border-line bg-panel px-4 py-3 text-sm text-steel">{message}<button onClick={() => setMessage('')} className="text-steel hover:text-ink">✕</button></div>}

      <div className="mt-5 flex gap-1 border-b border-line">
        {TABS.map((item) => (
          <button key={item.key} onClick={() => setTab(item.key)} className={`px-4 py-2.5 text-sm transition ${tab === item.key ? 'border-b-2 border-signal font-semibold text-ink' : 'text-steel hover:text-ink'}`}>{item.label}</button>
        ))}
      </div>

      {/* Tab 1 & 2 共用数据源 */}
      {(tab === 'overview' || tab === 'audit') && (
        <div className="mt-5 space-y-6">
          {tab === 'overview' && (
            <div className="flex flex-wrap gap-3">
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="搜索路径或标题…" className="w-64 rounded-lg border border-line px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-signal/30" />
              <select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)} className="rounded-lg border border-line px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-signal/30">
                <option value="">全部来源</option>
                {Object.entries(SOURCE_LABEL).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-lg border border-line px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-signal/30">
                <option value="">全部状态</option>
                <option value="ok">正常</option><option value="partial">部分配置</option><option value="missing">未配置</option><option value="auto">自动生成</option>
              </select>
            </div>
          )}

          {/* 统计卡 */}
          <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {[
              ['页面总数', data?.summary.total ?? 0], ['正常', data?.summary.ok ?? 0], ['部分配置', data?.summary.partial ?? 0], ['未配置', data?.summary.missing ?? 0], ['自动生成', data?.summary.auto ?? 0], ['待处理问题', data?.summary.issueCount ?? 0],
            ].map(([label, value]) => (
              <div key={String(label)} className="rounded-md border border-line bg-panel p-4">
                <p className="text-sm text-steel">{label}</p>
                <p className="mt-1 text-2xl font-bold text-ink">{value}</p>
              </div>
            ))}
          </div>

          {/* 内联编辑 / 新增表单 */}
          {(editing || showAdd) && (
            <div className="rounded-md border border-signal/40 bg-panel p-6">
              <h2 className="font-semibold text-ink">{showAdd ? '添加自定义路径' : '编辑 SEO 配置'}</h2>
              <p className="mt-1 text-sm text-steel">{showAdd ? '为前台页面添加独立的 SEO 元数据覆盖。' : `正在编辑：${editing?.path}`}</p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2"><label className={labelCls}>路径 *</label><input value={(editing || EMPTY_EDITOR).path} onChange={(e) => setEditing({ ...(editing || EMPTY_EDITOR), path: e.target.value })} disabled={!showAdd} placeholder="/products/heavy-truck" className={`${inputCls} ${!showAdd ? 'bg-canvas' : ''}`} /></div>
                <div><label className={labelCls}>SEO 标题</label><input value={(editing || EMPTY_EDITOR).title} onChange={(e) => setEditing({ ...(editing || EMPTY_EDITOR), title: e.target.value })} placeholder="建议 ≤ 60 字符" className={inputCls} /></div>
                <div><label className={labelCls}>SEO 描述</label><input value={(editing || EMPTY_EDITOR).description} onChange={(e) => setEditing({ ...(editing || EMPTY_EDITOR), description: e.target.value })} placeholder="建议 ≤ 160 字符" className={inputCls} /></div>
                <div><label className={labelCls}>关键词</label><input value={(editing || EMPTY_EDITOR).keywords} onChange={(e) => setEditing({ ...(editing || EMPTY_EDITOR), keywords: e.target.value })} className={inputCls} /></div>
                <div><label className={labelCls}>Canonical</label><input value={(editing || EMPTY_EDITOR).canonical} onChange={(e) => setEditing({ ...(editing || EMPTY_EDITOR), canonical: e.target.value })} className={inputCls} /></div>
                <div><label className={labelCls}>og:title</label><input value={(editing || EMPTY_EDITOR).ogTitle} onChange={(e) => setEditing({ ...(editing || EMPTY_EDITOR), ogTitle: e.target.value })} className={inputCls} /></div>
                <div><label className={labelCls}>og:description</label><input value={(editing || EMPTY_EDITOR).ogDescription} onChange={(e) => setEditing({ ...(editing || EMPTY_EDITOR), ogDescription: e.target.value })} className={inputCls} /></div>
                <div className="sm:col-span-2"><label className={labelCls}>og:image</label><input value={(editing || EMPTY_EDITOR).ogImage} onChange={(e) => setEditing({ ...(editing || EMPTY_EDITOR), ogImage: e.target.value })} placeholder="/images/xxx.webp" className={inputCls} /></div>
              </div>
              <div className="mt-5 flex gap-3">
                <button onClick={() => saveMeta(editing || EMPTY_EDITOR, showAdd)} disabled={busy} className="flex items-center gap-2 rounded-lg bg-signal px-5 py-2.5 text-sm font-semibold text-panel transition hover:bg-signal-dark disabled:opacity-50"><Save size={18} />{busy ? '保存中…' : '保存'}</button>
                <button onClick={() => { setEditing(null); setShowAdd(false) }} className="rounded-lg bg-canvas px-5 py-2.5 text-sm text-steel transition hover:bg-signal-soft">取消</button>
              </div>
            </div>
          )}

          <div className="overflow-x-auto rounded-md border border-line bg-panel">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b text-steel">
                <tr>
                  <th className="px-4 py-3">路径</th>
                  <th className="px-4 py-3">标题</th>
                  <th className="px-4 py-3">描述</th>
                  <th className="px-4 py-3">来源</th>
                  <th className="px-4 py-3">状态</th>
                  {tab === 'audit' && <th className="px-4 py-3">问题</th>}
                  <th className="px-4 py-3 text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data?.entries.map((entry) => (
                  <tr key={entry.path} className="hover:bg-canvas">
                    <td className="px-4 py-3 font-mono text-xs text-ink">{entry.path}</td>
                    <td className="max-w-56 px-4 py-3 text-ink">{entry.title || '—'}</td>
                    <td className="max-w-72 px-4 py-3 text-steel">{entry.description || '—'}</td>
                    <td className="px-4 py-3"><span className="rounded bg-canvas px-2 py-0.5 text-xs text-steel">{SOURCE_LABEL[entry.source]}</span></td>
                    <td className="px-4 py-3"><span className={`rounded px-2 py-0.5 text-xs font-medium ${STATUS_META[entry.status].cls}`}>{STATUS_META[entry.status].label}</span></td>
                    {tab === 'audit' && <td className="px-4 py-3"><span className="text-xs text-steel">{entry.issues.join('；') || '—'}</span></td>}
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        {entry.editable && <button title="编辑 SEO 配置" onClick={() => startEdit(entry)} className="rounded p-1.5 text-steel transition hover:bg-signal-soft hover:text-signal-dark"><Edit3 size={15} /></button>}
                        {entry.linkTo && <button title="跳转编辑" onClick={() => window.open(entry.linkTo, '_blank')} className="rounded p-1.5 text-steel transition hover:bg-signal-soft hover:text-signal-dark"><ExternalLink size={15} /></button>}
                        {entry.metaPath && <button title="删除 SEO 配置" onClick={() => removeMeta(entry.metaPath!)} className="rounded p-1.5 text-steel transition hover:bg-red-50 hover:text-red-600"><Trash2 size={15} /></button>}
                        {!entry.editable && !entry.linkTo && <span className="text-xs text-steel">只读</span>}
                      </div>
                    </td>
                  </tr>
                ))}
                {!data?.entries.length && (
                  <tr><td colSpan={tab === 'audit' ? 7 : 6} className="px-4 py-10 text-center text-steel">暂无匹配的页面</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3 站点提交 */}
      {tab === 'submit' && (
        <div className="mt-5 space-y-6">
          <div className="grid gap-4 md:grid-cols-3">
            {[['站点地址', health?.health?.siteUrlConfigured, '在系统环境变量 SITE_URL 配置'], ['IndexNow', health?.health?.indexNowConfigured, '在系统环境变量 INDEXNOW_KEY 配置'], ['Google Sitemap', health?.health?.googleConfigured, '需 Google 服务账号环境变量']].map(([name, ok, hint]) => (
              <div key={String(name)} className="rounded-md border border-line bg-panel p-5">
                <div className="flex items-center gap-2">
                  <p className="text-sm text-steel">{name}</p>
                  {ok ? <CheckCircle2 size={16} className="text-emerald-600" /> : <XCircle size={16} className="text-amber-500" />}
                </div>
                <p className={`mt-2 font-semibold ${ok ? 'text-emerald-700' : 'text-amber-700'}`}>{ok ? '已配置' : '未配置'}</p>
                <p className="mt-1 text-xs text-steel">{hint}</p>
              </div>
            ))}
          </div>
          <div className="rounded-md border border-line bg-panel p-6">
            <h2 className="font-semibold text-ink">站点索引提交</h2>
            <p className="mt-1 text-sm text-steel">Sitemap：<a className="text-signal-dark underline" href="/sitemap.xml" target="_blank" rel="noreferrer">/sitemap.xml</a>　Robots：<a className="text-signal-dark underline" href="/robots.txt" target="_blank" rel="noreferrer">/robots.txt</a>　已发布新闻：{health?.health?.publishedNews ?? 0}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button onClick={() => submit(['indexnow'])} disabled={busy} className="rounded bg-signal-dark px-4 py-2 text-sm font-semibold text-panel disabled:opacity-50">提交 IndexNow</button>
              <button onClick={() => submit(['google'])} disabled={busy} className="rounded border border-signal-dark px-4 py-2 text-sm font-semibold text-signal-dark disabled:opacity-50">提交 Google Sitemap</button>
              <button onClick={() => submit(['indexnow', 'google'])} disabled={busy} className="rounded bg-ink px-4 py-2 text-sm font-semibold text-panel disabled:opacity-50">全部提交</button>
            </div>
          </div>
          <div className="rounded-md border border-line bg-panel">
            <div className="border-b px-6 py-4"><h2 className="font-semibold text-ink">最近提交记录</h2></div>
            <table className="min-w-full text-left text-sm">
              <thead className="border-b text-steel"><tr><th className="px-4 py-3">渠道</th><th className="px-4 py-3">状态</th><th className="px-4 py-3">信息</th><th className="px-4 py-3">时间</th></tr></thead>
              <tbody className="divide-y divide-line">
                {health?.submissions?.map((s: any) => (
                  <tr key={s.id}><td className="px-4 py-3">{s.provider}</td><td className="px-4 py-3">{s.status}</td><td className="px-4 py-3 text-steel">{s.message || '—'}</td><td className="px-4 py-3 text-steel">{new Date(s.createdAt).toLocaleString('zh-CN')}</td></tr>
                ))}
                {!health?.submissions?.length && <tr><td colSpan={4} className="px-4 py-8 text-center text-steel">暂无提交记录</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 4 全局设置 */}
      {tab === 'global' && config && (
        <div className="mt-5 space-y-6">
          <div className="rounded-md border border-line bg-panel p-6">
            <h2 className="font-semibold text-ink">全局 SEO 设置</h2>
            <p className="mt-1 text-sm text-steel">影响站点标题后缀、默认分享图与站点地址。保存后立即对后续渲染生效。</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div><label className={labelCls}>站点名称</label><input value={config.siteName || ''} onChange={(e) => setConfig({ ...config, siteName: e.target.value })} placeholder="SINOTRUK TEAM" className={inputCls} /><p className="mt-1 text-xs text-steel">用于页面标题「页面名 | 站点名称」后缀</p></div>
              <div><label className={labelCls}>站点 URL</label><input value={config.siteUrl || ''} onChange={(e) => setConfig({ ...config, siteUrl: e.target.value })} placeholder="https://sinotrukteam.com" className={inputCls} /><p className="mt-1 text-xs text-steel">用于 canonical 与 sitemap 的绝对地址</p></div>
              <div><label className={labelCls}>默认分享图</label><input value={config.defaultShareImage || ''} onChange={(e) => setConfig({ ...config, defaultShareImage: e.target.value })} placeholder="/images/products/Heavy-Truck.webp" className={inputCls} /><p className="mt-1 text-xs text-steel">og:image 兜底图片（本地路径或完整地址）</p></div>
              <div><label className={labelCls}>默认语言</label><input value={config.defaultLocale || ''} onChange={(e) => setConfig({ ...config, defaultLocale: e.target.value })} placeholder="en" className={inputCls} /></div>
            </div>
            <button onClick={saveConfig} disabled={busy} className="mt-5 flex items-center gap-2 rounded-lg bg-signal px-5 py-2.5 text-sm font-semibold text-panel transition hover:bg-signal-dark disabled:opacity-50"><Save size={18} />{busy ? '保存中…' : '保存全局设置'}</button>
          </div>
          <div className="rounded-md border border-line bg-panel p-6">
            <div className="flex items-center gap-2"><Globe size={16} className="text-steel" /><h2 className="font-semibold text-ink">说明</h2></div>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-steel">
              <li>页面级 SEO：静态页 / 新闻 / 产品 / 配件等各自由各自管理页维护，此处「页面 SEO」可为其添加独立覆盖或自定义路径。</li>
              <li>SeoMeta 覆盖优先级高于各内容页自身 SEO 字段。</li>
              <li>站点为静态导出，修改后需重新构建部署以更新线上 sitemap / robots。</li>
            </ul>
          </div>
        </div>
      )}

      {tab === 'audit' && (
        <div className="rounded-md border border-line bg-panel p-6">
          <div className="flex items-center gap-2"><AlertTriangle size={16} className="text-steel" /><h2 className="font-semibold text-ink">待处理问题（{issuesList.length}）</h2><button onClick={loadOverview} className="ml-auto flex items-center gap-1 rounded-lg bg-canvas px-3 py-1.5 text-xs text-steel transition hover:bg-signal-soft"><RefreshCw size={13} />刷新</button></div>
          {issuesList.length === 0 && <p className="mt-4 py-6 text-center text-sm text-steel">没有待处理问题。</p>}
          <div className="mt-4 space-y-2">
            {issuesList.map((entry) => (
              <div key={entry.path} className="flex flex-wrap items-center gap-3 rounded-md border border-line bg-canvas px-4 py-3">
                <span className="font-mono text-xs text-ink">{entry.path}</span>
                <span className="text-xs text-steel">{entry.issues.join('；')}</span>
                <div className="ml-auto flex gap-2">
                  {entry.editable && <button onClick={() => startEdit(entry)} className="rounded bg-signal px-3 py-1.5 text-xs font-medium text-panel transition hover:bg-signal-dark">修复</button>}
                  {entry.linkTo && <button onClick={() => window.open(entry.linkTo, '_blank')} className="rounded border border-line px-3 py-1.5 text-xs text-steel transition hover:bg-signal-soft">跳转</button>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </AdminLayout>
  )
}
