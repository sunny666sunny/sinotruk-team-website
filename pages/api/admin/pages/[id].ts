import type { NextApiRequest, NextApiResponse } from 'next'
import { getAdminSession } from '@/lib/security/api-auth'
import { prisma } from '@/lib/db'
import { afterContentMutation } from '@/lib/content/mutation-effects'

type PageHandlerDependencies = {
  getAdminSession: typeof getAdminSession
  prisma: any
  afterContentMutation: typeof afterContentMutation
}

export function createPageHandler(overrides: Partial<PageHandlerDependencies> = {}) {
  const dependencies: PageHandlerDependencies = { getAdminSession, prisma, afterContentMutation, ...overrides }

  return async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (!dependencies.getAdminSession(req)) return res.status(401).json({ error: 'Unauthorized' })

    const id = req.query.id as string

    switch (req.method) {
      case 'GET': {
        const page = await dependencies.prisma.pageContent.findUnique({ where: { id } })
        if (!page) return res.status(404).json({ error: '页面未找到' })
        return res.status(200).json({ page })
      }

      case 'PUT': {
        const existing = await dependencies.prisma.pageContent.findUnique({ where: { id }, select: { id: true } })
        if (!existing) return res.status(404).json({ error: '页面未找到' })
        const { title, content, status, seoTitle, seoDescription, seoKeywords, canonical, ogTitle, ogDescription, ogImage, noindex } = req.body
        const page = await dependencies.prisma.pageContent.update({
          where: { id },
          data: {
            ...(title !== undefined && { title }),
            ...(content !== undefined && { content }),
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

      case 'DELETE': {
        const existing = await dependencies.prisma.pageContent.findUnique({ where: { id }, select: { id: true } })
        if (!existing) return res.status(404).json({ error: '页面未找到' })
        await dependencies.prisma.pageContent.delete({ where: { id } })
        await dependencies.afterContentMutation(res, ['/', `/${id}`])
        return res.status(200).json({ success: true, deleted: true, id })
      }

      default:
        return res.status(405).json({ error: 'Method not allowed' })
    }
  }
}

export default createPageHandler()