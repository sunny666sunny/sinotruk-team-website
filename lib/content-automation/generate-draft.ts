import type { FactPacket, FeedItem } from './types'
import type { GeneratedArticle } from './generate'
import { fingerprintUrl } from './fingerprint'

type FetchDocument = (url: string, policy: { allowedHosts: string[]; maxBytes: number; timeoutMs: number; maxRedirects: number }) => Promise<{ body: string }>
type JobRow = { id: string; sourceUrl: string; sourceTitle: string | null; sourceDate: string | null; status: string }

export interface GenerateDraftDeps {
  getJob: (jobId: string) => Promise<JobRow | null>
  setJobStatus: (jobId: string, status: string, meta?: { generatedPayload?: string; errorStage?: string; errorMessage?: string; publishedAt?: Date }) => Promise<unknown>
  fetchSourceDocument: FetchDocument
  extractFactPacket: (html: string, item: FeedItem) => FactPacket
  buildPrompt: (packet: FactPacket) => string
  completeJson: (prompt: string) => Promise<unknown>
  saveDraft: (article: GeneratedArticle, jobId: string) => Promise<{ newsId: string }>
}

const safePaths = (value: unknown) => (Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string' && item.startsWith('/') && item.length > 1) : [])

export function toGeneratedArticle(parsed: Partial<GeneratedArticle>, packet: FactPacket): GeneratedArticle {
  return {
    title: String(parsed.title || '').trim(),
    slug: String(parsed.slug || '').trim(),
    excerpt: String(parsed.excerpt || '').trim(),
    body: String(parsed.body || '').trim(),
    seoTitle: String(parsed.seoTitle || '').trim(),
    seoDescription: String(parsed.seoDescription || '').trim(),
    keywords: Array.isArray(parsed.keywords) ? parsed.keywords.filter((item): item is string => typeof item === 'string' && Boolean(item)) : [],
    relatedProductIds: safePaths(parsed.relatedProductIds),
    sourceUrl: packet.sourceUrl,
    sourceTitle: packet.sourceTitle,
    ...(packet.sourceDate ? { sourceDate: packet.sourceDate } : {}),
  }
}

export async function generateDraftFromJob(jobId: string, deps: GenerateDraftDeps) {
  const job = await deps.getJob(jobId)
  if (!job) throw new Error(`ContentJob ${jobId} 不存在`)
  if (job.status !== 'queued') return { status: job.status, skipped: true }

  await deps.setJobStatus(jobId, 'processing')

  let packet: FactPacket
  try {
    const host = new URL(job.sourceUrl).hostname
    const document = await deps.fetchSourceDocument(job.sourceUrl, { allowedHosts: [host], maxBytes: 2_000_000, timeoutMs: 15_000, maxRedirects: 3 })
    const item: FeedItem = { title: job.sourceTitle || '', url: job.sourceUrl, ...(job.sourceDate ? { date: job.sourceDate } : {}) }
    packet = deps.extractFactPacket(document.body, item)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    await deps.setJobStatus(jobId, 'failed', { errorStage: 'extract', errorMessage: message })
    return { status: 'failed', update: { status: 'failed', errorStage: 'extract', errorMessage: message } }
  }

  try {
    const parsed = await deps.completeJson(deps.buildPrompt(packet))
    const article = toGeneratedArticle(parsed as Partial<GeneratedArticle>, packet)
    await deps.saveDraft(article, jobId)
    return { status: 'draft' }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    await deps.setJobStatus(jobId, 'failed', { errorStage: 'generate', errorMessage: message })
    return { status: 'failed', update: { status: 'failed', errorStage: 'generate', errorMessage: message } }
  }
}

export async function defaultSaveDraft(article: GeneratedArticle, jobId: string, deps: { db?: any; now?: () => Date } = {}): Promise<{ newsId: string }> {
  const db = deps.db || (await import('@/lib/db')).prisma
  const now = deps.now || (() => new Date())
  let newsId = ''
  await db.$transaction(async (tx: any) => {
    const news = await tx.news.upsert({
      where: { slug: article.slug },
      create: {
        slug: article.slug, title: article.title, date: now().toISOString().slice(0, 10), image: '/images/news/banner-news.webp',
        excerpt: article.excerpt, content: article.body, category: 'Procurement Guides', tags: JSON.stringify(article.keywords),
        seoTitle: article.seoTitle, seoDescription: article.seoDescription, keywords: JSON.stringify(article.keywords),
        internalLinks: JSON.stringify(article.relatedProductIds), externalLinks: JSON.stringify([article.sourceUrl]),
        isPublished: false, sourceUrl: article.sourceUrl, sourceTitle: article.sourceTitle, sourceDate: article.sourceDate || null,
        sourceFingerprint: fingerprintUrl(article.sourceUrl), generatedBy: 'glm-4.5-flash',
      },
      update: {
        title: article.title, excerpt: article.excerpt, content: article.body, seoTitle: article.seoTitle,
        seoDescription: article.seoDescription, keywords: JSON.stringify(article.keywords), internalLinks: JSON.stringify(article.relatedProductIds),
        externalLinks: JSON.stringify([article.sourceUrl]), sourceTitle: article.sourceTitle, sourceDate: article.sourceDate || null, isPublished: false,
      },
    })
    newsId = news.id
    await tx.contentJob.update({ where: { id: jobId }, data: { status: 'draft', generatedPayload: JSON.stringify(article), newsId, errorStage: null, errorMessage: null } })
  })
  return { newsId }
}