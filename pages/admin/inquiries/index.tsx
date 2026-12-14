import { useEffect, useState } from 'react';
import Link from 'next/link';
import AdminLayout from '@/components/admin/AdminLayout';
import { Inbox } from 'lucide-react';

type Inquiry = { id: string; name: string; company?: string | null; phone: string; email: string; country: string; quantity?: number | null; useCase?: string | null; destinationPort?: string | null; selectionPayload: string[]; status: string; isRead: boolean; createdAt: string; };

const STATUS: Record<string, { label: string; color: string }> = {
  new: { label: '新询盘', color: 'bg-signal-soft text-signal-dark' },
  processing: { label: '处理中', color: 'bg-amber-50 text-amber-700' },
  resolved: { label: '已成交', color: 'bg-emerald-50 text-emerald-700' },
  archived: { label: '已归档', color: 'bg-canvas text-steel' },
};
const FILTERS = ['all', ...Object.keys(STATUS)];

export default function AdminInquiries() {
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  useEffect(() => { fetch('/api/admin/inquiries', { headers: { Authorization: `Bearer ${localStorage.getItem('admin_token') || ''}` } }).then((response) => response.json()).then((data) => setInquiries(data.inquiries || [])).finally(() => setLoading(false)); }, []);
  const rows = filter === 'all' ? inquiries : inquiries.filter((item) => item.status === filter);
  const count = (status: string) => status === 'all' ? inquiries.length : inquiries.filter((item) => item.status === status).length;

  return <AdminLayout title="询盘管理"><div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-steel">查看 RFQ 联系方式、采购要求和候选车型/配件。</p><div className="flex gap-1 rounded-md border border-line bg-panel p-1">{FILTERS.map((key) => <button key={key} onClick={() => setFilter(key)} className={`rounded-md px-3 py-1.5 text-sm transition ${filter === key ? 'bg-signal text-panel' : 'text-steel hover:bg-canvas'}`}>{key === 'all' ? '全部' : STATUS[key].label} <span className="ml-1 text-xs opacity-70">{count(key)}</span></button>)}</div></div>
    <div className="mt-4 rounded-md border border-line bg-panel">{loading ? <div className="overflow-x-auto"><table className="w-full"><tbody>{[0,0,0,0,0].map((_, i) => <tr key={i} className="border-b animate-pulse"><td className="px-4 py-4"><div className="h-4 w-40 rounded bg-canvas" /><div className="mt-2 h-3 w-28 rounded bg-canvas" /></td><td className="px-4 py-4"><div className="h-4 w-16 rounded bg-canvas" /></td><td className="px-4 py-4"><div className="h-4 w-40 rounded bg-canvas" /></td><td className="px-4 py-4"><div className="h-5 w-14 rounded-full bg-canvas" /></td><td className="px-4 py-4"><div className="h-4 w-24 rounded bg-canvas" /></td></tr>)}</tbody></table></div> : (rows.length === 0 ? <div className="flex flex-col items-center justify-center py-16 text-center"><Inbox size={40} className="text-steel" /><p className="mt-3 font-medium text-ink">暂无询盘数据</p><p className="mt-1 text-sm text-steel">当访客提交询盘表单后，将在此处展示联系方式与采购需求。</p></div> : <div className="overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-panel text-steel"><tr><th className="px-4 py-3">联系人</th><th className="px-4 py-3">国家</th><th className="px-4 py-3">采购需求</th><th className="px-4 py-3">状态</th><th className="px-4 py-3">提交时间</th></tr></thead><tbody className="divide-y">{rows.map((item) => <tr key={item.id} className={item.isRead ? '' : 'bg-signal/[0.04]'}><td className="px-4 py-4"><Link href={`/admin/inquiries/${item.id}`} className="group"><p className="font-semibold text-ink group-hover:text-signal">{item.name}{!item.isRead && <span className="ml-2 rounded bg-signal px-1.5 py-0.5 text-[10px] font-semibold text-panel">新</span>}</p><p className="text-steel">{item.email}</p><p className="text-steel">{item.phone}</p></Link></td><td className="px-4 py-4 text-ink">{item.country}</td><td className="px-4 py-4 text-ink"><p>{item.quantity ? `${item.quantity} unit(s)` : 'Quantity not specified'}</p><p>{item.useCase || 'Use case not specified'}</p><p>{item.destinationPort || 'Destination port not specified'}</p></td><td className="px-4 py-4"><span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS[item.status]?.color || STATUS.new.color}`}>{STATUS[item.status]?.label || item.status}</span></td><td className="px-4 py-4 text-steel">{new Date(item.createdAt).toLocaleString('zh-CN')}</td></tr>)}</tbody></table></div>)}</div></AdminLayout>;
}