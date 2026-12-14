import type { NextApiRequest, NextApiResponse } from 'next'
import { getAdminSession } from '@/lib/security/api-auth'
import { prisma } from '@/lib/db'
import { afterContentMutation } from '@/lib/content/mutation-effects'

type Dependencies = {
  getAdminSession: typeof getAdminSession
  prisma: any
  afterContentMutation: typeof afterContentMutation
}

export function createNewsCategoryHandler(overrides: Partial<Dependencies> = {}) {
  const dependencies: Dependencies = { getAdminSession, prisma, afterContentMutation, ...overrides }

  return async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (!dependencies.getAdminSession(req)) return res.status(401).json({ error: 'Unauthorized' })

    switch (req.method) {
      case 'GET': {
        const [categories, groups] = await Promise.all([
          dependencies.prisma.newsCategory.findMany({ orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] }),
          dependencies.prisma.news.groupBy({ by: ['category'], _count: { _all: true } }),
        ])
        const counts: Record<string, number> = {}
        for (const group of groups) counts[group.category || ''] = group._count._all
        return res.status(200).json({ categories: categories.map((category: any) => ({ ...category, newsCount: counts[category.name] || 0 })) })
      }

      case 'POST': {
        const { name, description, sortOrder, isActive } = req.body
        const trimmed = typeof name === 'string' ? name.trim() : ''
        if (!trimmed) return res.status(400).json({ error: '分类名称不能为空' })
        const existing = await dependencies.prisma.newsCategory.findUnique({ where: { name: trimmed } })
        if (existing) return res.status(409).json({ error: '分类名称已存在' })
        const category = await dependencies.prisma.newsCategory.create({
          data: { name: trimmed, description: description || null, sortOrder: Number(sortOrder) || 0, isActive: isActive !== false },
        })
        await dependencies.afterContentMutation(res, ['/news'])
        return res.status(200).json({ category })
      }

      case 'PUT': {
        const id = req.query.id as string
        const existing = await dependencies.prisma.newsCategory.findUnique({ where: { id } })
        if (!existing) return res.status(404).json({ error: '分类未找到' })
        const { name, description, sortOrder, isActive } = req.body
        const nextName = name !== undefined && name !== null ? String(name).trim() : existing.name
        if (!nextName) return res.status(400).json({ error: '分类名称不能为空' })
        if (nextName !== existing.name) {
          const duplicate = await dependencies.prisma.newsCategory.findUnique({ where: { name: nextName } })
          if (duplicate) return res.status(409).json({ error: '分类名称已存在' })
          await dependencies.prisma.news.updateMany({ where: { category: existing.name }, data: { category: nextName } })
        }
        const category = await dependencies.prisma.newsCategory.update({
          where: { id },
          data: {
            ...(name !== undefined && name !== null && { name: nextName }),
            ...(description !== undefined && { description: description || null }),
            ...(sortOrder !== undefined && { sortOrder: Number(sortOrder) || 0 }),
            ...(isActive !== undefined && { isActive }),
          },
        })
        await dependencies.afterContentMutation(res, ['/news'])
        return res.status(200).json({ category })
      }

      case 'DELETE': {
        const id = req.query.id as string
        const existing = await dependencies.prisma.newsCategory.findUnique({ where: { id } })
        if (!existing) return res.status(404).json({ error: '分类未找到' })
        const count = await dependencies.prisma.news.count({ where: { category: existing.name } })
        if (count > 0) return res.status(400).json({ error: `该分类下有 ${count} 篇新闻，请先修改新闻分类后再删除` })
        await dependencies.prisma.newsCategory.delete({ where: { id } })
        await dependencies.afterContentMutation(res, ['/news'])
        return res.status(200).json({ success: true })
      }

      default:
        return res.status(405).json({ error: 'Method not allowed' })
    }
  }
}

export default createNewsCategoryHandler()
