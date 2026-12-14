import type { NextApiRequest, NextApiResponse } from 'next'
import { getAdminSession } from '@/lib/security/api-auth'
import { prisma } from '@/lib/db'
import { afterContentMutation } from '@/lib/content/mutation-effects'

type CategoryHandlerDependencies = {
  getAdminSession: typeof getAdminSession
  prisma: any
  afterContentMutation: typeof afterContentMutation
}

function slugify(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export function createCategoryHandler(overrides: Partial<CategoryHandlerDependencies> = {}) {
  const dependencies: CategoryHandlerDependencies = { getAdminSession, prisma, afterContentMutation, ...overrides }

  return async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (!dependencies.getAdminSession(req)) return res.status(401).json({ error: 'Unauthorized' })

    const id = req.query.id as string

    switch (req.method) {
      case 'GET': {
        const category = await dependencies.prisma.category.findUnique({
          where: { id },
          include: { subcategories: { orderBy: { sortOrder: 'asc' } } },
        })
        if (!category) return res.status(404).json({ error: 'Category not found' })
        return res.status(200).json({ category })
      }

      case 'PUT': {
        const existing = await dependencies.prisma.category.findUnique({ where: { id }, select: { id: true } })
        if (!existing) return res.status(404).json({ error: 'Category not found' })
        const { name, description, tagline, fullDesc, bannerImage, image, icon, sortOrder, subcategories } = req.body
        const category = await dependencies.prisma.category.update({
          where: { id },
          data: {
            ...(name !== undefined && { name }),
            ...(description !== undefined && { description }),
            ...(tagline !== undefined && { tagline }),
            ...(fullDesc !== undefined && { fullDesc }),
            ...(bannerImage !== undefined && { bannerImage }),
            ...(image !== undefined && { image }),
            ...(icon !== undefined && { icon }),
            ...(sortOrder !== undefined && { sortOrder }),
          },
        })

        // Manage subcategories safely: upsert provided entries, only remove ones not referenced by products.
        if (Array.isArray(subcategories)) {
          const existingSubs: { id: string }[] = await dependencies.prisma.subcategory.findMany({ where: { categoryId: id }, select: { id: true } })
          const providedIds = new Set(subcategories.filter((sub: any) => sub && typeof sub === 'object' && typeof sub.id === 'string' && sub.id).map((sub: any) => sub.id))
          for (const sub of subcategories) {
            if (!sub || typeof sub !== 'object') continue
            const subName = typeof (sub as any).name === 'string' ? (sub as any).name.trim() : ''
            if (!subName) continue
            const subId = (sub as any).id
            const subSortOrder = (sub as any).sortOrder
            if (typeof subId === 'string' && subId) {
              await dependencies.prisma.subcategory.update({ where: { id: subId }, data: { name: subName, ...(subSortOrder !== undefined && { sortOrder: Number(subSortOrder) }) } })
            } else {
              const newId = `${id}:${slugify(subName) || `sub-${Date.now()}`}`
              await dependencies.prisma.subcategory.upsert({
                where: { id: newId },
                create: { id: newId, categoryId: id, name: subName, ...(subSortOrder !== undefined && { sortOrder: Number(subSortOrder) }) },
                update: { name: subName },
              })
            }
          }
          for (const existingSub of existingSubs) {
            if (providedIds.has(existingSub.id)) continue
            const linked = await dependencies.prisma.product.count({ where: { subcategoryId: existingSub.id } })
            if (linked === 0) await dependencies.prisma.subcategory.delete({ where: { id: existingSub.id } })
          }
        }

        await dependencies.afterContentMutation(res, ['/products', `/products/${id}`])
        return res.status(200).json({ category })
      }

      case 'DELETE': {
        const linked = await dependencies.prisma.product.count({ where: { categoryId: id } })
        if (linked > 0) return res.status(409).json({ error: '该分类下存在产品，无法删除' })
        await dependencies.prisma.category.delete({ where: { id } })
        await dependencies.afterContentMutation(res, ['/products', `/products/${id}`])
        return res.status(200).json({ success: true, deleted: true, id })
      }

      default:
        return res.status(405).json({ error: 'Method not allowed' })
    }
  }
}

export default createCategoryHandler()