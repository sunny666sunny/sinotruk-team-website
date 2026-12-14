import type { NextApiRequest, NextApiResponse } from 'next'
import { getAdminSession } from '@/lib/security/api-auth'
import { prisma } from '@/lib/db'
import { afterContentMutation } from '@/lib/content/mutation-effects'

/** 仅当分类存在于分类表时才保留，否则归为未分类，保证与前台 Tab 一致。 */
async function resolveStoredCategory(value: unknown, client: any): Promise<string | null> {
  if (typeof value !== 'string' || !value.trim()) return null
  const name = value.trim()
  const row = await client.newsCategory.findUnique({ where: { name }, select: { name: true } })
  return row ? name : null
}

function parseJsonArray(value: unknown): unknown[] {
  if (Array.isArray(value)) return value
  if (typeof value !== 'string' || !value) return []
  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function toJsonArray(value: unknown, fallback = '[]'): string {
  return Array.isArray(value) ? JSON.stringify(value) : fallback
}

function withParsedArrays(row: any) {
  return {
    ...row,
    tags: parseJsonArray(row.tags),
    keywords: parseJsonArray(row.keywords),
    internalLinks: parseJsonArray(row.internalLinks),
    externalLinks: parseJsonArray(row.externalLinks),
  }
}

type NewsCollectionDependencies = {
  getAdminSession: typeof getAdminSession
  prisma: any
  afterContentMutation: typeof afterContentMutation
}

export function createNewsCollectionHandler(overrides: Partial<NewsCollectionDependencies> = {}) {
  const dependencies: NewsCollectionDependencies = { getAdminSession, prisma, afterContentMutation, ...overrides }

  return async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (!dependencies.getAdminSession(req)) return res.status(401).json({ error: 'Unauthorized' })

    switch (req.method) {
      case 'GET': {
        const page = Math.max(1, Number(req.query.page) || 1)
        const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20))
        const search = typeof req.query.search === 'string' && req.query.search.trim() ? req.query.search.trim() : undefined
        const category = typeof req.query.category === 'string' && req.query.category.trim() ? req.query.category.trim() : undefined
        const where: Record<string, unknown> = {}
        if (category) where.category = category
        if (search) where.OR = [{ title: { contains: search } }, { excerpt: { contains: search } }]
        const [rows, total, categoryGroups] = await Promise.all([
          dependencies.prisma.news.findMany({ where, orderBy: { date: 'desc' }, skip: (page - 1) * limit, take: limit }),
          dependencies.prisma.news.count({ where }),
          dependencies.prisma.news.groupBy({ by: ['category'], _count: { _all: true } }),
        ])
        const categoryCounts: Record<string, number> = {}
        for (const group of categoryGroups) categoryCounts[group.category || ''] = group._count._all
        return res.status(200).json({ news: rows.map(withParsedArrays), total, totalPages: Math.max(1, Math.ceil(total / limit)), page, categoryCounts })
      }

      case 'POST': {
        const { slug, title, date, image, excerpt, content, category, tags, seoTitle, seoDescription, keywords, internalLinks, externalLinks, isPublished, generatedBy } = req.body
        if (!slug || !title || !date || !image || !excerpt || !content) {
          return res.status(400).json({ error: '缺少必填字段：slug、title、date、image、excerpt、content' })
        }
        const news = await dependencies.prisma.news.create({
          data: {
            slug,
            title,
            date,
            image,
            excerpt,
            content,
            ...(category !== undefined && { category: await resolveStoredCategory(category, dependencies.prisma) }),
            tags: toJsonArray(tags),
            seoTitle: seoTitle || title,
            seoDescription: seoDescription || excerpt,
            keywords: toJsonArray(keywords),
            internalLinks: toJsonArray(internalLinks),
            externalLinks: toJsonArray(externalLinks),
            ...(isPublished !== undefined && { isPublished }),
            ...(generatedBy !== undefined && { generatedBy }),
          },
        })
        await dependencies.afterContentMutation(res, ['/news', `/news/${news.slug}`])
        return res.status(200).json({ news: withParsedArrays(news) })
      }

      default:
        return res.status(405).json({ error: 'Method not allowed' })
    }
  }
}

export default createNewsCollectionHandler()