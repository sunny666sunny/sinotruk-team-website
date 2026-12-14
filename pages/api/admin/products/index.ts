import type { NextApiRequest, NextApiResponse } from 'next'
import { getAdminSession } from '@/lib/security/api-auth'
import { prisma } from '@/lib/db'
import { afterContentMutation, productPublicPath } from '@/lib/content/mutation-effects'

function multiWhere(search?: string, category?: string) {
  const where: Record<string, unknown> = {}
  if (category && category !== 'all') where.categoryId = category
  if (search) where.OR = [{ name: { contains: search } }, { description: { contains: search } }]
  return where
}

type ProductCollectionDependencies = {
  getAdminSession: typeof getAdminSession
  prisma: any
  afterContentMutation: typeof afterContentMutation
  productPublicPath: typeof productPublicPath
}

export function createProductCollectionHandler(overrides: Partial<ProductCollectionDependencies> = {}) {
  const dependencies: ProductCollectionDependencies = {
    getAdminSession,
    prisma,
    afterContentMutation,
    productPublicPath,
    ...overrides,
  }

  return async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (!dependencies.getAdminSession(req)) return res.status(401).json({ error: 'Unauthorized' })

    switch (req.method) {
      case 'GET': {
        const page = Math.max(1, Number(req.query.page) || 1)
        const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20))
        const search = typeof req.query.search === 'string' && req.query.search.trim() ? req.query.search.trim() : undefined
        const category = typeof req.query.category === 'string' ? req.query.category : undefined
        const where = multiWhere(search, category)
        const [rows, total] = await Promise.all([
          dependencies.prisma.product.findMany({
            where,
            include: { category: true, subcategory: true },
            orderBy: [{ categoryId: 'asc' }, { sortOrder: 'asc' }, { name: 'asc' }],
            skip: (page - 1) * limit,
            take: limit,
          }),
          dependencies.prisma.product.count({ where }),
        ])
        return res.status(200).json({ products: rows, total, totalPages: Math.max(1, Math.ceil(total / limit)), page })
      }

      case 'POST': {
        const { id, name, categoryId, subcategoryId, description, image, bannerImage, isActive, sortOrder } = req.body
        if (!id || !name || !categoryId || !subcategoryId || !description || !image) {
          return res.status(400).json({ error: '缺少必填字段：id、name、categoryId、subcategoryId、description、image' })
        }
        const product = await dependencies.prisma.product.create({
          data: {
            id,
            name,
            categoryId,
            subcategoryId,
            description,
            image,
            ...(bannerImage !== undefined && { bannerImage }),
            ...(isActive !== undefined && { isActive }),
            ...(sortOrder !== undefined && { sortOrder }),
          },
        })
        await dependencies.afterContentMutation(res, ['/products', `/products/${categoryId}`, dependencies.productPublicPath(categoryId, subcategoryId, id)])
        return res.status(200).json({ product })
      }

      default:
        return res.status(405).json({ error: 'Method not allowed' })
    }
  }
}

export default createProductCollectionHandler()