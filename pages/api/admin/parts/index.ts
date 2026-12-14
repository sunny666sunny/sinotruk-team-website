import type { NextApiRequest, NextApiResponse } from 'next'
import { getAdminSession } from '@/lib/security/api-auth'
import { prisma } from '@/lib/db'
import { afterContentMutation } from '@/lib/content/mutation-effects'

function multiWhere(search?: string, category?: string) {
  const where: Record<string, unknown> = {}
  if (category && category !== 'all') where.category = category
  if (search) where.OR = [{ name: { contains: search } }, { partNumber: { contains: search } }]
  return where
}

type PartCollectionDependencies = {
  getAdminSession: typeof getAdminSession
  prisma: any
  afterContentMutation: typeof afterContentMutation
}

export function createPartCollectionHandler(overrides: Partial<PartCollectionDependencies> = {}) {
  const dependencies: PartCollectionDependencies = { getAdminSession, prisma, afterContentMutation, ...overrides }

  return async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (!dependencies.getAdminSession(req)) return res.status(401).json({ error: 'Unauthorized' })

    switch (req.method) {
      case 'GET': {
        const page = Math.max(1, Number(req.query.page) || 1)
        const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50))
        const search = typeof req.query.search === 'string' && req.query.search.trim() ? req.query.search.trim() : undefined
        const category = typeof req.query.category === 'string' ? req.query.category : undefined
        const where = multiWhere(search, category)
        const [rows, total] = await Promise.all([
          dependencies.prisma.part.findMany({
            where,
            orderBy: [{ category: 'asc' }, { sortOrder: 'asc' }, { name: 'asc' }],
            skip: (page - 1) * limit,
            take: limit,
          }),
          dependencies.prisma.part.count({ where }),
        ])
        return res.status(200).json({ parts: rows, total, totalPages: Math.max(1, Math.ceil(total / limit)), page })
      }

      case 'POST': {
        const { name, partNumber, category, description, image, isActive, sortOrder } = req.body
        if (!name || !partNumber || !category || !description || !image) {
          return res.status(400).json({ error: '缺少必填字段：name、partNumber、category、description、image' })
        }
        const part = await dependencies.prisma.part.create({
          data: { name, partNumber, category, description, image, ...(isActive !== undefined && { isActive }), ...(sortOrder !== undefined && { sortOrder }) },
        })
        await dependencies.afterContentMutation(res, ['/parts', `/parts/${partNumber}`])
        return res.status(200).json({ part })
      }

      default:
        return res.status(405).json({ error: 'Method not allowed' })
    }
  }
}

export default createPartCollectionHandler()