import type { NextApiRequest, NextApiResponse } from 'next'
import { prisma } from '@/lib/db'
import { getAdminSession } from '@/lib/security/api-auth'

const JOB_STATUSES = ['queued', 'processing', 'draft', 'published', 'failed'] as const

type Dependencies = { prisma: any; getAdminSession: typeof getAdminSession }

export function createContentJobsHandler(overrides: Partial<Dependencies> = {}) {
  const dependencies: Dependencies = { prisma, getAdminSession, ...overrides }
  return async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (!dependencies.getAdminSession(req)) return res.status(401).json({ error: 'Unauthorized' })
    if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })

    const status = (req.query?.status ? String(req.query.status).trim() : '') || undefined
    if (status && !(JOB_STATUSES as readonly string[]).includes(status)) {
      return res.status(400).json({ error: '无效的状态值' })
    }

    const where = status ? { status } : {}
    const [total, grouped] = await Promise.all([
      dependencies.prisma.contentJob.count({ where }),
      dependencies.prisma.contentJob.groupBy({ by: ['status'], _count: { _all: true } }),
    ])

    const jobs = await dependencies.prisma.contentJob.findMany({ where, include: { source: { select: { name: true } }, news: { select: { slug: true } } }, orderBy: { updatedAt: 'desc' }, take: 200 })

    const counts: Record<string, number> = {}
    for (const row of grouped) counts[String(row.status)] = row._count._all

    const result = { filter: status, total, jobs, counts }
    return res.status(200).json(result)
  }
}

export default createContentJobsHandler()