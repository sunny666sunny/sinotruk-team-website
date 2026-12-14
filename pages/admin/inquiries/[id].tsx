import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import AdminLayout from '@/components/admin/AdminLayout'
import { ArrowLeft, Mail, Phone, Globe, Building, Truck, Wrench, Package, MessageSquare, Save } from 'lucide-react'

const TOKEN = () => localStorage.getItem('admin_token') || ''

type Inquiry = {
  id: string; name: string; company?: string | null; phone: string; email: string; country: string;
  message?: string | null; product?: string | null; destinationPort?: string | null; quantity?: number | null;
  useCase?: string | null; configuration?: string | null; selectionPayload: string[]; status: string;
  notes?: string | null; isRead: boolean; createdAt: string;
}

const STATUS: Record<string, { label: string; color: string }> = {
  new: { label: '新询盘', color: 'bg-signal-soft text-signal-dark' },
  processing: { label: '处理中', color: 'bg-amber-50 text-amber-700' },
  resolved: { label: '已成交', color: 'bg-emerald-50 text-emerald-700' },
  archived: { label: '已归档', color: 'bg-canvas text-steel' },
}

export default function InquiryDetailPage() {
  const router = useRouter()
  const id = String(router.query.id || '')
  const [inquiry, setInquiry] = useState<Inquiry | null>(null)
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const update = useCallback((patch: Record<string, unknown>, reload = true) =>
    fetch(`/api/admin/inquiries/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN()}` }, body: JSON.stringify(patch) })
      .then(async (r) => { const d = await r.json(); if (!r.ok) throw new Error(d.error || '更新失败'); if (reload) { setInquiry(d.inquiry) } return d })
      .catch((e) => setError(e instanceof Error ? e.message : '更新失败')), [id])

  const load = useCallback(() => fetch(`/api/admin/inquiries/${id}`, { headers: { Authorization: `Bearer ${TOKEN()}` } })
    .then(async (r) => { const d = await r.json(); if (!r.ok) throw new Error(d.error || '加载失败'); return d.inquiry })
    .then((row) => { setInquiry(row); setNotes(row.notes || ''); setError(''); return row })
    .catch((e) => setError(e instanceof Error ? e.message : '加载失败')), [id])

  useEffect(() => { if (id) load().then((row) => { if (row && !row.isRead) update({ isRead: true }, false) }).catch(() => {}) }, [id, load, update])

  const saveNotes = () => { setError(''); setSaving(true); update({ notes }).finally(() => setSaving(false)) }
  const setStatus = (status: string) => { setError(''); update({ status }).catch(() => {}) }

  const info = [
    { icon: Mail, label: '邮箱', value: inquiry?.email, href: inquiry ? `mailto:${inquiry.email}` : undefined },
    { icon: Phone, label: '电话', value: inquiry?.phone, href: inquiry ? `tel:${inquiry.phone.replace(/\s+/g, '')}` : undefined },
    { icon: Globe, label: '国家/地区', value: inquiry?.country },
    { icon: Building, label: '公司', value: inquiry?.company },
  ]
  const demand = [
    { icon: Truck, label: '意向车型/配件', value: inquiry?.product },
    { icon: Package, label: '数量', value: inquiry?.quantity ? `${inquiry.quantity} unit(s)` : undefined },
    { icon: Wrench, label: '应用场景', value: inquiry?.useCase },
    { icon: Globe, label: '目的港', value: inquiry?.destinationPort },
    { icon: Package, label: '配置要求', value: inquiry?.configuration },
  ].filter((row) => row.value)

  return (
    <AdminLayout title="询盘详情">
      <button onClick={() => router.back()} className="mb-4 flex items-center gap-1 text-sm text-steel hover:text-ink"><ArrowLeft size={16} />返回列表</button>

      {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          <div className="rounded-md border border-line bg-panel p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-signal/10 text-signal font-semibold">{(inquiry?.name || '?').slice(0, 1)}</div>
                <div>
                  <p className="font-semibold text-ink">{inquiry?.name}</p>
                  <p className="text-sm text-steel">{inquiry ? new Date(inquiry.createdAt).toLocaleString('zh-CN') : ''}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {(Object.keys(STATUS)).map((key) => (
                  <button key={key} onClick={() => setStatus(key)} className={`rounded-full px-3 py-1 text-xs font-medium transition ${inquiry?.status === key ? STATUS[key].color + ' ring-2 ring-current' : 'bg-panel text-steel hover:bg-canvas'}`}>{STATUS[key].label}</button>
                ))}
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {info.map(({ icon: Icon, label, value, href }) => (
                <div key={label} className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-canvas text-steel"><Icon size={16} /></div>
                  <div className="min-w-0"><p className="text-xs text-steel">{label}</p>{value ? (href ? <a href={href} className="text-sm text-signal hover:underline break-all">{value}</a> : <p className="text-sm text-ink break-all">{value}</p>) : <p className="text-sm text-steel">—</p>}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-md border border-line bg-panel p-6">
            <h3 className="mb-3 text-sm font-semibold text-ink">采购需求</h3>
            {demand.length ? <div className="grid gap-4 sm:grid-cols-2">{demand.map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-canvas text-steel"><Icon size={16} /></div>
                <div className="min-w-0"><p className="text-xs text-steel">{label}</p><p className="text-sm text-ink break-all">{value}</p></div>
              </div>
            ))}</div> : <p className="text-sm text-steel">未提供额外采购需求</p>}

            {!!inquiry?.selectionPayload?.length && (
              <div className="mt-5">
                <p className="mb-2 text-xs text-steel">候选清单</p>
                <div className="flex flex-wrap gap-2">
                  {inquiry.selectionPayload.map((item) => <span key={item} className="rounded-full bg-signal/10 px-3 py-1 text-xs text-signal font-mono">{item}</span>)}
                </div>
              </div>
            )}

            {inquiry?.message && <div className="mt-5 border-t pt-5"><p className="mb-2 text-xs text-steel">留言</p><p className="whitespace-pre-wrap text-sm leading-6 text-ink">{inquiry.message}</p></div>}
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-md border border-line bg-panel p-5">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink"><MessageSquare size={16} className="text-signal" />跟进备注</h3>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={7} placeholder="记录联系情况、报价进度、跟进计划…" className="w-full resize-none rounded-lg border border-line p-3 text-sm outline-none focus:ring-2 focus:ring-signal" />
            <button onClick={saveNotes} disabled={saving} className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-signal px-4 py-2.5 text-sm font-semibold text-panel transition hover:bg-signal-dark disabled:opacity-50"><Save size={16} />{saving ? '保存中…' : '保存备注'}</button>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}