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

type NewsArchiveClient = {
  news: {
    update(args: { where: { id: string }; data: { isPublished: false } }): Promise<{ id: string; slug: string }>
  }
}

export function archiveNews(client: NewsArchiveClient, id: string) {
  return client.news.update({ where: { id }, data: { isPublished: false } })
}

type NewsHandlerDependencies = {
  getAdminSession: typeof getAdminSession
  prisma: any
  afterContentMutation: typeof afterContentMutation
}

export function createNewsHandler(overrides: Partial<NewsHandlerDependencies> = {}) {
  const dependencies: NewsHandlerDependencies = { getAdminSession, prisma, afterContentMutation, ...overrides }

  return async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (!dependencies.getAdminSession(req)) return res.status(401).json({ error: 'Unauthorized' })

    const id = req.query.id as string

    switch (req.method) {
      case 'GET': {
        const news = await dependencies.prisma.news.findUnique({ where: { id } })
        if (!news) return res.status(404).json({ error: '新闻未找到' })
        return res.status(200).json(withParsedArrays(news))
      }

      case 'PUT': {
        const previous = await dependencies.prisma.news.findUnique({ where: { id }, select: { id: true, slug: true } })
        if (!previous) return res.status(404).json({ error: '新闻未找到' })
        const { slug, title, date, image, excerpt, content, category, tags, seoTitle, seoDescription, keywords, internalLinks, externalLinks, isPublished } = req.body
        const news = await dependencies.prisma.news.update({
          where: { id },
          data: {
            ...(slug !== undefined && { slug }),
            ...(title !== undefined && { title }),
            ...(date !== undefined && { date }),
            ...(image !== undefined && { image }),
            ...(excerpt !== undefined && { excerpt }),
            ...(content !== undefined && { content }),
            ...(category !== undefined && { category: await resolveStoredCategory(category, dependencies.prisma) }),
            ...(tags !== undefined && { tags: toJsonArray(tags) }),
            ...(seoTitle !== undefined && { seoTitle }),
            ...(seoDescription !== undefined && { seoDescription }),
            ...(keywords !== undefined && { keywords: toJsonArray(keywords) }),
            ...(internalLinks !== undefined && { internalLinks: toJsonArray(internalLinks) }),
            ...(externalLinks !== undefined && { externalLinks: toJsonArray(externalLinks) }),
            ...(isPublished !== undefined && { isPublished }),
          },
        })
        await dependencies.afterContentMutation(res, [
          '/news', `/news/${news.slug}`,
          ...(previous.slug !== news.slug ? [`/news/${previous.slug}`] : []),
        ])
        return res.status(200).json({ news: withParsedArrays(news) })
      }

      case 'DELETE': {
        const existing = await dependencies.prisma.news.findUnique({ where: { id }, select: { id: true, slug: true } })
        if (!existing) return res.status(404).json({ error: '新闻未找到' })
        await archiveNews(dependencies.prisma, id)
        await dependencies.afterContentMutation(res, ['/news', `/news/${existing.slug}`])
        return res.status(200).json({ success: true, archived: true, id })
      }

      default:
        return res.status(405).json({ error: 'Method not allowed' })
    }
  }
}

export default createNewsHandler()