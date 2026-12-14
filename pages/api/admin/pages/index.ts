import type { NextApiRequest, NextApiResponse } from 'next'
import { getAdminSession } from '@/lib/security/api-auth'
import { prisma } from '@/lib/db'
import { afterContentMutation } from '@/lib/content/mutation-effects'

type PageCollectionDependencies = {
  getAdminSession: typeof getAdminSession
  prisma: any
  afterContentMutation: typeof afterContentMutation
}

export function createPageCollectionHandler(overrides: Partial<PageCollectionDependencies> = {}) {
  const dependencies: PageCollectionDependencies = { getAdminSession, prisma, afterContentMutation, ...overrides }

  return async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (!dependencies.getAdminSession(req)) return res.status(401).json({ error: 'Unauthorized' })

    switch (req.method) {
      case 'GET': {
        const page = Math.max(1, Number(req.query.page) || 1)
        const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50))
        const search = typeof req.query.search === 'string' && req.query.search.trim() ? req.query.search.trim() : undefined
        const status = typeof req.query.status === 'string' && (req.query.status === 'draft' || req.query.status === 'published') ? req.query.status : undefined
        const where: Record<string, unknown> = {
          ...(search ? { OR: [{ id: { contains: search } }, { title: { contains: search } }] } : {}),
          ...(status ? { status } : {}),
        }
        const [rows, total] = await Promise.all([
          dependencies.prisma.pageContent.findMany({ where, orderBy: { updatedAt: 'desc' }, skip: (page - 1) * limit, take: limit }),
          dependencies.prisma.pageContent.count({ where }),
        ])
        return res.status(200).json({ pages: rows, total, totalPages: Math.max(1, Math.ceil(total / limit)), page })
      }

      case 'POST': {
        const { id, title, content, status, seoTitle, seoDescription, seoKeywords, canonical, ogTitle, ogDescription, ogImage, noindex } = req.body
        if (!id || !title) return res.status(400).json({ error: '缺少必填字段：id、title' })
        const page = await dependencies.prisma.pageContent.create({
          data: {
            id, title,
            content: content !== undefined ? content : '{}',
            ...(status !== undefined && { status }),
            ...(seoTitle !== undefined && { seoTitle }),
            ...(seoDescription !== undefined && { seoDescription }),
            ...(seoKeywords !== undefined && { seoKeywords }),
            ...(canonical !== undefined && { canonical }),
            ...(ogTitle !== undefined && { ogTitle }),
            ...(ogDescription !== undefined && { ogDescription }),
            ...(ogImage !== undefined && { ogImage }),
            ...(noindex !== undefined && { noindex }),
          },
        })
        await dependencies.afterContentMutation(res, ['/', `/${id}`])
        return res.status(200).json({ page })
      }

      default:
        return res.status(405).json({ error: 'Method not allowed' })
    }
  }
}

export default createPageCollectionHandler()