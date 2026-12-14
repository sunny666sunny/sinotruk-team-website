import { useState, useEffect } from 'react'
import AdminLayout from '@/components/admin/AdminLayout'
import { Save, ChevronDown, Settings as SettingsIcon, Plus, Trash2, UserRound, KeyRound } from 'lucide-react'

const TOKEN = () => typeof window === 'undefined' ? '' : window.localStorage.getItem('admin_token') || ''

type SettingRow = { key: string; value: string }
type Field = { key: string; label: string; hint: string; placeholder: string; type?: 'password' }

const GROUPS: { title: string; desc: string; fields: Field[] }[] = [
  {
    title: '站点基础信息',
    desc: '品牌名称、站点描述等全局信息',
    fields: [
      { key: 'site_name', label: '站点名称', hint: '网站品牌名，展示在页脚与标题栏', placeholder: 'SINOTRUK' },
      { key: 'site_description', label: '站点描述', hint: '一句话描述站点主营外贸业务', placeholder: 'SINOTRUK International Trade' },
    ],
  },
  {
    title: '联系方式',
    desc: '客户联系信息，用于页脚与询盘回复',
    fields: [
      { key: 'contact_phone', label: '联系电话', hint: '含国家区号，例如 +86-531-85588888', placeholder: '+86-531-85588888' },
      { key: 'contact_email', label: '联系邮箱', hint: '客户业务咨询邮箱', placeholder: 'info@sinotrukteam.com' },
      { key: 'contact_address', label: '公司地址', hint: '页脚展示的公司英文地址', placeholder: 'No. 777 Huaao Road, Hi-tech Zone, Jinan, China' },
    ],
  },
  {
    title: '社交链接',
    desc: '社交媒体主页地址，留空则不展示',
    fields: [
      { key: 'social_facebook', label: 'Facebook', hint: '品牌主页完整链接', placeholder: 'https://facebook.com/...' },
      { key: 'social_twitter', label: 'Twitter / X', hint: '品牌主页完整链接', placeholder: 'https://twitter.com/...' },
      { key: 'social_linkedin', label: 'LinkedIn', hint: '品牌主页完整链接', placeholder: 'https://linkedin.com/company/...' },
      { key: 'social_youtube', label: 'YouTube', hint: '频道完整链接', placeholder: 'https://youtube.com/@...' },
      { key: 'social_whatsapp', label: 'WhatsApp', hint: '业务联系号码', placeholder: '+8613800000000' },
      { key: 'social_wechat', label: 'WeChat', hint: '微信业务号', placeholder: 'sinotruk_team' },
    ],
  },
  {
    title: 'AI 服务配置',
    desc: '内容生成与联网检索所需的服务密钥与模型参数',
    fields: [
      { key: 'serper_api_key', label: 'Serper API Key', type: 'password', hint: '用于联网检索补全缺失内容。在 https://serper.dev 获取', placeholder: '输入 Serper.dev 的 API Key' },
    ],
  },
]

const KNOWN_KEYS = new Set(GROUPS.flatMap((g) => g.fields.map((f) => f.key)))

type SettingsRequest = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>

export async function submitSettings(settings: SettingRow[], request: SettingsRequest = fetch) {
  const response = await request('/api/admin/settings', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN()}` },
    body: JSON.stringify({ settings }),
  })
  let data: { error?: string } = {}
  try {
    data = await response.json()
  } catch {
    data = {}
  }
  if (!response.ok) throw new Error(data.error || '保存失败，请稍后重试')
  return data
}

export default function SettingsAdmin() {
  const [values, setValues] = useState<Record<string, string>>({})
  const [custom, setCustom] = useState<SettingRow[]>([])
  const [showCustom, setShowCustom] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const [account, setAccount] = useState({ username: '', currentPassword: '', newPassword: '', confirmPassword: '' })
  const [accountSaving, setAccountSaving] = useState(false)
  const [accountSaved, setAccountSaved] = useState(false)

  const fetchSettings = () => {
    setLoading(true)
    fetch('/api/admin/settings', { headers: { Authorization: `Bearer ${TOKEN()}` } })
      .then(async (r) => { const d = await r.json(); if (!r.ok) throw new Error(d.error || '加载失败'); return d.settings || [] })
      .then((rows: SettingRow[]) => {
        const map: Record<string, string> = {}
        for (const field of GROUPS.flatMap((g) => g.fields)) map[field.key] = ''
        for (const row of rows) if (KNOWN_KEYS.has(row.key)) map[row.key] = row.value
        setValues(map)
        setCustom(rows.filter((row) => !KNOWN_KEYS.has(row.key)))
      })
      .catch((e) => setError(e instanceof Error ? e.message : '加载失败'))
      .finally(() => setLoading(false))
  }
  useEffect(() => { fetchSettings() }, [])

  const saveAccount = async () => {
    setError(''); setAccountSaved(false)
    if (!account.currentPassword) return setError('请输入当前密码')
    if (account.newPassword && account.newPassword.length < 8) return setError('新密码至少需要 8 位')
    if (account.newPassword !== account.confirmPassword) return setError('两次输入的新密码不一致')
    setAccountSaving(true)
    try {
      const response = await fetch('/api/admin/auth/account', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN()}` },
        body: JSON.stringify({ currentPassword: account.currentPassword, username: account.username, newPassword: account.newPassword }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || '账号修改失败')
      window.localStorage.setItem('admin_token', data.token)
      setAccount((current) => ({ ...current, currentPassword: '', newPassword: '', confirmPassword: '' }))
      setAccountSaved(true)
      setTimeout(() => setAccountSaved(false), 2500)
    } catch (e) {
      setError(e instanceof Error ? e.message : '账号修改失败')
    } finally {
      setAccountSaving(false)
    }
  }

  const save = async () => {
    setError(''); setSaved(false); setSaving(true)
    const payload: SettingRow[] = [
      ...GROUPS.flatMap((g) => g.fields).map((f) => ({ key: f.key, value: (values[f.key] || '').trim() })),
      ...custom.filter((c) => c.key.trim()),
    ]
    try {
      await submitSettings(payload)
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
      fetchSettings()
    } catch (e) {
      setError(e instanceof Error ? e.message : '保存失败，请稍后重试')
    } finally {
      setSaving(false)
    }
  }

  const input = (field: Field) =>
    <input type={field.type || 'text'} value={values[field.key] || ''} onChange={(e) => setValues({ ...values, [field.key]: e.target.value })} placeholder={field.placeholder} autoComplete={field.type === 'password' ? 'new-password' : undefined} className="w-full rounded-lg border border-line px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-signal" />

  return (
    <AdminLayout title="系统设置">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">系统设置</h1>
          <p className="mt-1 text-sm text-steel">按分组维护站点基础信息、联系方式与社交链接</p>
        </div>
        <button onClick={save} disabled={saving || loading} className="flex items-center gap-2 rounded-lg bg-signal px-5 py-2.5 text-sm font-semibold text-panel transition hover:bg-signal-dark disabled:opacity-50"><Save size={18} />{saving ? '保存中…' : '保存全部设置'}</button>
      </div>

      {error && <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {saved && <div className="mt-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">设置已保存</div>}

      {loading ? (
        <div className="flex items-center justify-center py-24"><div className="h-8 w-8 animate-spin rounded-full border-b-2 border-signal" /></div>
      ) : (
        <>
          <section className="mt-6 rounded-md border border-line bg-panel">
            <div className="border-b px-6 py-4"><div className="flex items-center gap-2"><UserRound size={18} className="text-signal" /><div><h2 className="font-semibold text-ink">后台账号安全</h2><p className="mt-0.5 text-sm text-steel">修改后台登录账号或密码需要验证当前密码</p></div></div></div>
            <div className="grid gap-x-8 gap-y-5 px-6 py-5 sm:grid-cols-2">
              <label className="block"><span className="mb-1.5 block text-sm font-medium text-ink">新账号</span><input value={account.username} onChange={(e) => setAccount({ ...account, username: e.target.value })} placeholder="留空则保持当前账号" autoComplete="username" className="w-full rounded-lg border border-line px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-signal" /></label>
              <label className="block"><span className="mb-1.5 block text-sm font-medium text-ink">当前密码</span><input type="password" value={account.currentPassword} onChange={(e) => setAccount({ ...account, currentPassword: e.target.value })} autoComplete="current-password" className="w-full rounded-lg border border-line px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-signal" /></label>
              <label className="block"><span className="mb-1.5 block text-sm font-medium text-ink">新密码</span><input type="password" value={account.newPassword} onChange={(e) => setAccount({ ...account, newPassword: e.target.value })} placeholder="至少 8 位；留空则不修改" autoComplete="new-password" className="w-full rounded-lg border border-line px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-signal" /></label>
              <label className="block"><span className="mb-1.5 block text-sm font-medium text-ink">确认新密码</span><input type="password" value={account.confirmPassword} onChange={(e) => setAccount({ ...account, confirmPassword: e.target.value })} autoComplete="new-password" className="w-full rounded-lg border border-line px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-signal" /></label>
            </div>
            <div className="flex items-center justify-between border-t px-6 py-4"><p className="flex items-center gap-2 text-xs text-steel"><KeyRound size={15} />修改成功后当前登录会话会自动更新</p><button type="button" onClick={saveAccount} disabled={accountSaving || loading} className="flex items-center gap-2 rounded-lg bg-signal px-4 py-2.5 text-sm font-semibold text-panel transition hover:bg-signal-dark disabled:opacity-50"><Save size={17} />{accountSaving ? '保存中…' : '保存账号安全设置'}</button></div>
            {accountSaved && <div className="border-t bg-green-50 px-6 py-3 text-sm text-green-700">账号安全设置已保存</div>}
          </section>
          {GROUPS.map((group) => (
            <section key={group.title} className="mt-6 rounded-md border border-line bg-panel">
              <div className="border-b px-6 py-4">
                <h2 className="font-semibold text-ink">{group.title}</h2>
                <p className="mt-0.5 text-sm text-steel">{group.desc}</p>
              </div>
              <div className="grid gap-x-8 gap-y-5 px-6 py-5 sm:grid-cols-2">
                {group.fields.map((field) => (
                  <div key={field.key} className="sm:col-span-1">
                    <label className="mb-1.5 block text-sm font-medium text-ink">{field.label}</label>
                    {input(field)}
                    {field.hint && <p className="mt-1 text-xs text-steel">{field.hint}</p>}
                  </div>
                ))}
              </div>
            </section>
          ))}

          <div className="mt-6 rounded-md border border-line bg-panel">
            <button onClick={() => setShowCustom(!showCustom)} className="flex w-full items-center justify-between px-6 py-4 text-left">
              <div className="flex items-center gap-2"><SettingsIcon size={18} className="text-steel" /><div><h2 className="font-semibold text-ink">自定义设置项</h2><p className="text-sm text-steel">{custom.length} 项未归类</p></div></div>
              <ChevronDown size={18} className={`text-steel transition ${showCustom ? 'rotate-180' : ''}`} />
            </button>
            {showCustom && (
              <div className="border-t px-6 py-5">
                {custom.length === 0 && <p className="py-4 text-center text-sm text-steel">暂无自定义设置项</p>}
                {custom.map((row, index) => (
                  <div key={index} className="mb-3 flex items-center gap-3">
                    <input value={row.key} onChange={(e) => { const s = [...custom]; s[index] = { ...s[index], key: e.target.value }; setCustom(s) }} placeholder="Key" className="w-56 rounded-lg border border-line px-3 py-2.5 font-mono text-sm outline-none focus:ring-2 focus:ring-signal" />
                    <input value={row.value} onChange={(e) => { const s = [...custom]; s[index] = { ...s[index], value: e.target.value }; setCustom(s) }} placeholder="Value" className="flex-1 rounded-lg border border-line px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-signal" />
                    <button onClick={() => setCustom(custom.filter((_, j) => j !== index))} className="p-2 text-red-500 hover:bg-red-50 rounded"><Trash2 size={16} /></button>
                  </div>
                ))}
                <button onClick={() => setCustom([...custom, { key: '', value: '' }])} className="mt-2 flex items-center gap-2 rounded-lg bg-canvas px-4 py-2 text-sm text-steel transition hover:bg-signal-soft"><Plus size={16} />添加自定义项</button>
              </div>
            )}
          </div>
        </>
      )}
    </AdminLayout>
  )
}