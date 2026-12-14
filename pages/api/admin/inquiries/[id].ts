import type { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '@/lib/db';
import { getAdminSession } from '@/lib/security/api-auth';
import { readRfqSelection } from '@/lib/procurement/rfq';

type Dependencies = { prisma: any; getAdminSession: typeof getAdminSession };

export const INQUIRY_STATUSES = ['new', 'processing', 'resolved', 'archived'] as const;
export type InquiryStatus = (typeof INQUIRY_STATUSES)[number];

export function createInquiryDetailHandler(overrides: Partial<Dependencies> = {}) {
  const dependencies: Dependencies = { prisma, getAdminSession, ...overrides };

  return async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (!dependencies.getAdminSession(req)) return res.status(401).json({ error: 'Unauthorized' });
    const id = String(req.query.id || '').trim();
    if (!id) return res.status(400).json({ error: '缺少 id' });

    if (req.method === 'GET') {
      const row = await dependencies.prisma.inquiry.findUnique({ where: { id } });
      if (!row) return res.status(404).json({ error: '询盘不存在' });
      return res.status(200).json({ inquiry: { ...row, selectionPayload: readRfqSelection(row.selectionPayload) } });
    }

    if (req.method === 'PATCH') {
      const data: Record<string, unknown> = {};
      if (req.body?.status !== undefined) {
        const status = String(req.body.status);
        if (!(INQUIRY_STATUSES as readonly string[]).includes(status)) return res.status(400).json({ error: '无效的状态值' });
        data.status = status;
      }
      if (typeof req.body?.notes === 'string') data.notes = req.body.notes.trim() || null;
      if (typeof req.body?.isRead === 'boolean') data.isRead = req.body.isRead;
      if (!Object.keys(data).length) return res.status(400).json({ error: '缺少可更新字段' });

      const updated = await dependencies.prisma.inquiry.update({ where: { id }, data });
      return res.status(200).json({ inquiry: { ...updated, selectionPayload: readRfqSelection(updated.selectionPayload) } });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  };
}

export default createInquiryDetailHandler();