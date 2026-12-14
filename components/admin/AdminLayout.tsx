import { useEffect, useState, type ReactNode } from 'react'
import { useRouter } from 'next/router'
import Link from 'next/link'
import { LayoutDashboard, Package, Newspaper, FileText, Image, Mail, Search, Settings, LogOut, ChevronLeft, ChevronRight, Truck, Layers, Sparkles, Wrench, Rss, ListChecks, Menu, X, Tags } from 'lucide-react'

const groups = [
  { label: '概览', items: [{ href: '/admin', label: '仪表盘', icon: LayoutDashboard }] },
  { label: '产品', items: [
    { href: '/admin/products', label: '产品管理', icon: Package },
    { href: '/admin/products/categories', label: '分类管理', icon: Layers },
    { href: '/admin/parts', label: '配件管理', icon: Wrench },
  ] },
  { label: '内容', items: [
    { href: '/admin/news', label: '新闻管理', icon: Newspaper },
    { href: '/admin/news-categories', label: '新闻分类', icon: Tags },
    { href: '/admin/pages', label: '页面管理', icon: FileText },
    { href: '/admin/media', label: '媒体库', icon: Image },
  ] },
  { label: '运营', items: [
    { href: '/admin/inquiries', label: '询盘管理', icon: Mail },
    { href: '/admin/seo', label: 'SEO 优化', icon: Search },
  ] },
  { label: 'AI 工具', items: [
    { href: '/admin/ai', label: 'AI 工具', icon: Sparkles },
    { href: '/admin/content-sources', label: '内容来源', icon: Rss },
    { href: '/admin/content-jobs', label: '内容任务', icon: ListChecks },
  ] },
  { label: '系统', items: [{ href: '/admin/settings', label: '系统设置', icon: Settings }] },
]

export default function AdminLayout({ children, title }: { children: ReactNode; title: string }) {
  const router = useRouter()
  const [collapsed, setCollapsed] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('admin_token')
    if (!token) {
      router.replace('/admin/login')
      return
    }
    fetch('/api/admin/auth/check', { headers: { Authorization: `Bearer ${token}` } })
      .then((response) => { if (!response.ok) throw new Error('Unauthorized'); setLoading(false) })
      .catch(() => { localStorage.removeItem('admin_token'); router.replace('/admin/login') })
  }, [router])

  const logout = async () => {
    await fetch('/api/admin/auth/logout', { method: 'POST' })
    localStorage.removeItem('admin_token')
    router.replace('/admin/login')
  }

  const nav = (compact = false) => groups.map((group) => (
    <div key={group.label} className={group.items[0].href === '/admin' ? 'pt-1' : ''}>
      {!compact && <div className="px-4 pb-1 pt-4 text-[11px] font-medium uppercase tracking-wider text-rail-ink/60">{group.label}</div>}
      {group.items.map((item) => {
        const active = router.pathname === item.href || router.pathname.startsWith(`${item.href}/`)
        return (
          <Link key={item.href} href={item.href} onClick={() => setDrawer(false)} title={compact ? item.label : undefined}
            className={`mx-2 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${active ? 'bg-signal font-medium text-rail-active' : 'text-rail-ink hover:bg-rail-hover hover:text-rail-active'}`}>
            <item.icon size={18} />{!compact && <span>{item.label}</span>}
          </Link>
        )
      })}
    </div>
  ))

  if (loading) return <div className="flex min-h-screen items-center justify-center bg-canvas"><div className="h-8 w-8 animate-spin rounded-full border-b-2 border-signal" /></div>

  return <div className="flex min-h-screen bg-canvas text-ink">
    {/* 深色侧栏（桌面端） */}
    <aside className={`${collapsed ? 'w-[68px]' : 'w-60'} sticky top-0 hidden h-screen flex-shrink-0 flex-col bg-rail transition-all md:flex`}>
      <div className={`flex items-center gap-3 px-4 py-5 ${collapsed ? 'justify-center px-0' : ''}`}>
        <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-signal text-white"><Truck size={16} /></div>
        {!collapsed && <span className="text-sm font-bold tracking-wide text-rail-active">SINOTRUK 后台</span>}
      </div>
      <nav className="flex-1 space-y-1 pb-4" aria-label="后台菜单">{nav(collapsed)}</nav>
      <div className="space-y-1 border-t border-rail-border p-2 pb-4">
        <button onClick={() => setCollapsed(!collapsed)} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-rail-ink transition-colors hover:bg-rail-hover hover:text-rail-active ${collapsed ? 'justify-center px-0' : ''}`} aria-label={collapsed ? '展开菜单' : '收起菜单'}>
          {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}{!collapsed && <span>收起菜单</span>}
        </button>
        <button onClick={logout} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-rail-ink transition-colors hover:bg-red-900/40 hover:text-red-300 ${collapsed ? 'justify-center px-0' : ''}`}>
          <LogOut size={18} />{!collapsed && <span>退出登录</span>}
        </button>
      </div>
    </aside>

    {/* 内容区 */}
    <div className="flex min-w-0 flex-1 flex-col">
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-line bg-panel/95 px-4 py-3 backdrop-blur md:px-6 md:py-4">
        <div className="flex items-center gap-2">
          <button className="-ml-1 rounded-lg p-1.5 text-steel hover:bg-canvas md:hidden" onClick={() => setDrawer(true)} aria-label="打开菜单"><Menu size={20} /></button>
          <h1 className="text-lg font-semibold text-ink md:text-xl">{title}</h1>
        </div>
        <Link href="/" target="_blank" className="text-sm font-medium text-signal hover:text-signal-dark hover:underline">查看网站 →</Link>
      </header>
      <main className="flex-1 p-4 md:p-6">{children}</main>
    </div>

    {/* 移动端抽屉（深色） */}
    {drawer && (
      <div className="fixed inset-0 z-50 md:hidden">
        <div className="absolute inset-0 bg-black/50" onClick={() => setDrawer(false)} />
        <aside className="absolute left-0 top-0 flex h-full w-64 flex-col bg-rail p-3 shadow-lg">
          <div className="flex items-center justify-between px-2 py-2">
            <div className="flex items-center gap-2"><div className="flex h-8 w-8 items-center justify-center rounded-lg bg-signal text-white"><Truck size={16} /></div><span className="text-sm font-bold text-rail-active">SINOTRUK 后台</span></div>
            <button className="rounded-lg p-1.5 text-rail-ink hover:bg-rail-hover" onClick={() => setDrawer(false)} aria-label="关闭菜单"><X size={18} /></button>
          </div>
          <nav className="flex-1 space-y-1 py-2" aria-label="后台菜单">{nav(false)}</nav>
          <button onClick={logout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-rail-ink hover:bg-red-900/40 hover:text-red-300"><LogOut size={18} />退出登录</button>
        </aside>
      </div>
    )}
  </div>
}
