import type { NextApiRequest, NextApiResponse } from 'next'
import { getAdminSession } from '@/lib/security/api-auth'
import { prisma } from '@/lib/db'

type CategoryCollectionDependencies = {
  getAdminSession: typeof getAdminSession
  prisma: any
}

export function createCategoryCollectionHandler(overrides: Partial<CategoryCollectionDependencies> = {}) {
  const dependencies: CategoryCollectionDependencies = { getAdminSession, prisma, ...overrides }

  return async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (!dependencies.getAdminSession(req)) return res.status(401).json({ error: 'Unauthorized' })

    switch (req.method) {
      case 'GET': {
        const categories = await dependencies.prisma.category.findMany({
          include: { subcategories: { orderBy: { sortOrder: 'asc' } } },
          orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        })
        return res.status(200).json({ categories })
      }

      case 'POST': {
        const { id, name, sortOrder } = req.body
        if (!id || !name) return res.status(400).json({ error: '缺少必填字段：id、name' })
        const category = await dependencies.prisma.category.create({
          data: { id, name, ...(sortOrder !== undefined && { sortOrder }) },
        })
        return res.status(200).json({ category })
      }

      default:
        return res.status(405).json({ error: 'Method not allowed' })
    }
  }
}

export default createCategoryCollectionHandler()