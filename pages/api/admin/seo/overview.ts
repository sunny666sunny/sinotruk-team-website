import type { NextApiRequest, NextApiResponse } from 'next'
import { getAdminSession } from '@/lib/security/api-auth'
import { prisma } from '@/lib/db'
import { productPublicPath } from '@/lib/content/mutation-effects'
import { productCategories } from '@/data/siteConfig'

export type SeoOverviewEntry = {
  path: string
  source: 'page' | 'news' | 'category' | 'product' | 'part' | 'seo-meta'
  title: string
  description: string
  keywords: string
  metaPath?: string
  linkTo?: string
  editable: boolean
  status: 'ok' | 'partial' | 'missing' | 'auto'
  issues: string[]
}

export type SeoOverviewSummary = {
  total: number
  ok: number
  partial: number
  missing: number
  auto: number
  issueCount: number
  duplicateTitles: number
}

const TITLE_LIMIT = 60
const DESC_LIMIT = 160

type Dependencies = {
  getAdminSession: typeof getAdminSession
  prisma: any
  productCategories: { id: string; name: string; seoTitle?: string; seoDescription?: string; subcategories?: { id: string }[] }[]
}

function computeIssues(title: string, description: string, duplicates: Set<string>): string[] {
  const issues: string[] = []
  if (!title) issues.push('缺 SEO 标题')
  else if (title.length > TITLE_LIMIT) issues.push(`标题过长(${title.length}>${TITLE_LIMIT})`)
  if (!description) issues.push('缺 SEO 描述')
  else if (description.length > DESC_LIMIT) issues.push(`描述过长(${description.length}>${DESC_LIMIT})`)
  if (title && duplicates.has(title)) issues.push('标题与其他页面重复')
  return issues
}

export function createSeoOverviewHandler(overrides: Partial<Dependencies> = {}) {
  const dependencies: Dependencies = { getAdminSession, prisma, productCategories, ...overrides }

  return async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (!dependencies.getAdminSession(req)) return res.status(401).json({ error: 'Unauthorized' })
    if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })

    const [metaRows, pages, news, products, parts] = await Promise.all([
      dependencies.prisma.seoMeta.findMany(),
      dependencies.prisma.pageContent.findMany({ where: { status: 'published' } }),
      dependencies.prisma.news.findMany({ where: { isPublished: true } }),
      dependencies.prisma.product.findMany({ where: { isActive: true } }),
      dependencies.prisma.part.findMany({ where: { isActive: true } }),
    ])

    const map = new Map<string, SeoOverviewEntry>()

    const put = (path: string, entry: Omit<SeoOverviewEntry, 'path' | 'editable' | 'status' | 'issues'>) => {
      const existing = map.get(path)
      if (existing) return
      map.set(path, { path, ...entry, editable: false, status: 'missing', issues: [] })
    }

    for (const page of pages) {
      put(`/${page.id}`, {
        source: 'page',
        title: page.seoTitle || page.title || '',
        description: page.seoDescription || '',
        keywords: page.seoKeywords || '',
        linkTo: `/admin/pages/edit?id=${encodeURIComponent(page.id)}`,
      })
    }

    for (const item of news) {
      put(`/news/${item.slug}`, {
        source: 'news',
        title: item.seoTitle || item.title || '',
        description: item.seoDescription || item.excerpt || '',
        keywords: item.keywords || '',
        linkTo: `/admin/news/${item.id}`,
      })
    }

    for (const category of dependencies.productCategories) {
      put(`/products/${category.id}`, {
        source: 'category',
        title: category.seoTitle || category.name,
        description: category.seoDescription || '',
        keywords: '',
      })
    }

    for (const product of products) {
      put(productPublicPath(product.categoryId, product.subcategoryId, product.id), {
        source: 'product',
        title: product.name || '',
        description: product.description || '',
        keywords: '',
      })
    }

    for (const part of parts) {
      put(`/parts/${part.id.replace(/^part-/, '')}`, {
        source: 'part',
        title: part.name || '',
        description: part.description || '',
        keywords: '',
      })
    }

    // SeoMeta 覆盖：命中已有条目则挂载 metaPath，否则作为独立自定义路径
    for (const row of metaRows) {
      const existing = map.get(row.path)
      const effectiveTitle = row.title || existing?.title || ''
      const effectiveDesc = row.description || existing?.description || ''
      const effectiveKeywords = row.keywords || existing?.keywords || ''
      if (existing) {
        existing.title = effectiveTitle
        existing.description = effectiveDesc
        existing.keywords = effectiveKeywords
        existing.metaPath = row.path
        existing.editable = true
      } else {
        map.set(row.path, {
          path: row.path,
          source: 'seo-meta',
          title: effectiveTitle,
          description: effectiveDesc,
          keywords: effectiveKeywords,
          metaPath: row.path,
          editable: true,
          status: 'missing',
          issues: [],
        })
      }
    }

    // 统计重复标题
    const titleCounts = new Map<string, number>()
    for (const entry of map.values()) if (entry.title) titleCounts.set(entry.title, (titleCounts.get(entry.title) || 0) + 1)
    const duplicates = new Set([...titleCounts.entries()].filter(([, count]) => count > 1).map(([title]) => title))

    const entries: SeoOverviewEntry[] = []
    for (const entry of map.values()) {
      entry.issues = entry.source === 'product' || entry.source === 'part'
        ? (entry.title ? [] : ['自动生成标题'])
        : computeIssues(entry.title, entry.description, duplicates)
      entry.status = entry.source === 'product' || entry.source === 'part'
        ? 'auto'
        : entry.title && entry.description
          ? 'ok'
          : entry.title || entry.description
            ? 'partial'
            : 'missing'
      entries.push(entry)
    }

    const { search = '', source = '', status = '' } = req.query as Record<string, string>
    const filtered = entries.filter((entry) => {
      if (search && !`${entry.path} ${entry.title}`.toLowerCase().includes(search.toLowerCase())) return false
      if (source && entry.source !== source) return false
      if (status && entry.status !== status) return false
      return true
    })

    const summary: SeoOverviewSummary = {
      total: entries.length,
      ok: entries.filter((entry) => entry.status === 'ok').length,
      partial: entries.filter((entry) => entry.status === 'partial').length,
      missing: entries.filter((entry) => entry.status === 'missing').length,
      auto: entries.filter((entry) => entry.status === 'auto').length,
      issueCount: entries.reduce((sum, entry) => sum + entry.issues.length, 0),
      duplicateTitles: duplicates.size,
    }

    return res.status(200).json({ entries: filtered, summary })
  }
}

export default createSeoOverviewHandler()
