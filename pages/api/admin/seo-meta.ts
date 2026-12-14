import type { NextApiRequest, NextApiResponse } from 'next'
import { getAdminSession } from '@/lib/security/api-auth'
import { prisma } from '@/lib/db'
import { afterContentMutation } from '@/lib/content/mutation-effects'

type SeoMetaDependencies = {
  getAdminSession: typeof getAdminSession
  prisma: any
  afterContentMutation: typeof afterContentMutation
}

export function createSeoMetaHandler(overrides: Partial<SeoMetaDependencies> = {}) {
  const dependencies: SeoMetaDependencies = { getAdminSession, prisma, afterContentMutation, ...overrides }

  return async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (!dependencies.getAdminSession(req)) return res.status(401).json({ error: 'Unauthorized' })

    const path = typeof req.query.path === 'string' ? req.query.path : undefined

    switch (req.method) {
      case 'GET': {
        const metas = path
          ? await dependencies.prisma.seoMeta.findMany({ where: { path } })
          : await dependencies.prisma.seoMeta.findMany({ orderBy: { path: 'asc' } })
        return res.status(200).json({ metas })
      }

      case 'PUT': {
        const { path: target, title, description, keywords, ogTitle, ogDescription, ogImage, canonical } = req.body
        if (!target || !title || !description) return res.status(400).json({ error: '缺少必填字段：path、title、description' })
        const meta = await dependencies.prisma.seoMeta.upsert({
          where: { path: target },
          update: { title, description, ...(keywords !== undefined && { keywords }), ...(ogTitle !== undefined && { ogTitle }), ...(ogDescription !== undefined && { ogDescription }), ...(ogImage !== undefined && { ogImage }), ...(canonical !== undefined && { canonical }) },
          create: { path: target, title, description, ...(keywords !== undefined && { keywords }), ...(ogTitle !== undefined && { ogTitle }), ...(ogDescription !== undefined && { ogDescription }), ...(ogImage !== undefined && { ogImage }), ...(canonical !== undefined && { canonical }) },
        })
        await dependencies.afterContentMutation(res, ['/', target])
        return res.status(200).json({ meta })
      }

      case 'DELETE': {
        if (!path) return res.status(400).json({ error: '缺少 path 参数' })
        const existing = await dependencies.prisma.seoMeta.findUnique({ where: { path }, select: { id: true } })
        if (!existing) return res.status(404).json({ error: '未找到该路径的 SEO 配置' })
        await dependencies.prisma.seoMeta.delete({ where: { path } })
        await dependencies.afterContentMutation(res, ['/', path])
        return res.status(200).json({ success: true, deleted: true, path })
      }

      default:
        return res.status(405).json({ error: 'Method not allowed' })
    }
  }
}

export default createSeoMetaHandler()
