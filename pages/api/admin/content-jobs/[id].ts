import type { NextApiRequest, NextApiResponse } from 'next'
import { prisma } from '@/lib/db'
import { getAdminSession } from '@/lib/security/api-auth'
import { fetchSourceDocument } from '@/lib/content-automation/feed'
import { extractFactPacket } from '@/lib/content-automation/extract'
import { buildEditorialPrompt } from '@/lib/content-automation/generate'
import { completeJson } from '@/lib/ai/glm'
import { defaultSaveDraft, generateDraftFromJob } from '@/lib/content-automation/generate-draft'
import { publishGeneratedArticle } from '@/lib/content-automation/publish'
import type { GeneratedArticle } from '@/lib/content-automation/generate'

const RETRYABLE = ['failed', 'draft']

type Dependencies = {
  getAdminSession: typeof getAdminSession
  prisma: any
  run: typeof generateDraftFromJob
  publish: typeof publishGeneratedArticle
}

function parseArticle(raw: string | object | null | undefined): GeneratedArticle | null {
  if (!raw) return null
  let parsed: any = raw
  if (typeof raw === 'string') {
    try { parsed = JSON.parse(raw) } catch { return null }
  }
  return {
      title: String(parsed.title || ''), slug: String(parsed.slug || ''), excerpt: String(parsed.excerpt || ''),
      body: String(parsed.body || ''), seoTitle: String(parsed.seoTitle || ''), seoDescription: String(parsed.seoDescription || ''),
      keywords: Array.isArray(parsed.keywords) ? parsed.keywords : [],
      relatedProductIds: Array.isArray(parsed.relatedProductIds) ? parsed.relatedProductIds : [],
      sourceUrl: String(parsed.sourceUrl || ''), sourceTitle: String(parsed.sourceTitle || ''),
      ...(parsed.sourceDate ? { sourceDate: String(parsed.sourceDate) } : {}),
  }
}

export function createContentJobDetailHandler(overrides: Partial<Dependencies> = {}) {
  const dependencies: Dependencies = { getAdminSession, prisma, run: generateDraftFromJob, publish: publishGeneratedArticle, ...overrides }

  return async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (!dependencies.getAdminSession(req)) return res.status(401).json({ error: 'Unauthorized' })
    const id = String(req.query.id || '').trim()
    if (!id) return res.status(400).json({ error: '缺少 id' })

    if (req.method === 'GET') {
      const job = await dependencies.prisma.contentJob.findUnique({ where: { id }, include: { source: { select: { name: true } }, news: { select: { slug: true, title: true, isPublished: true } } } })
      if (!job) return res.status(404).json({ error: '任务不存在' })
      return res.status(200).json({ job, article: parseArticle(job.generatedPayload) })
    }

    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

    const action = String(req.body?.action || '').trim()

    if (action === 'retry') {
      const job = await dependencies.prisma.contentJob.findUnique({ where: { id } })
      if (!job) return res.status(404).json({ error: '任务不存在' })
      if (!(RETRYABLE as readonly string[]).includes(job.status)) return res.status(400).json({ error: `当前状态 ${job.status} 不可重试` })

      await dependencies.prisma.contentJob.update({ where: { id }, data: { status: 'queued', errorStage: null, errorMessage: null } })
      const result = await dependencies.run(id, {
        getJob: async (jid) => dependencies.prisma.contentJob.findUnique({ where: { id: jid } }),
        setJobStatus: async (jid, status, meta = {}) => dependencies.prisma.contentJob.update({ where: { id: jid }, data: { status, errorStage: meta.errorStage ?? null, errorMessage: meta.errorMessage ?? null } }),
        fetchSourceDocument, extractFactPacket, buildPrompt: buildEditorialPrompt, completeJson, saveDraft: defaultSaveDraft,
      })
      return res.status(result.status === 'draft' ? 201 : 200).json({ result })
    }

    if (action === 'publish') {
      const article = parseArticle(req.body?.article ?? null)
      if (!article || !article.slug || !article.title) return res.status(400).json({ error: '草稿内容不完整' })
      const job = await dependencies.prisma.contentJob.findUnique({ where: { id }, select: { status: true } })
      if (!job) return res.status(404).json({ error: '任务不存在' })
      if (job.status !== 'draft' && job.status !== 'published') return res.status(400).json({ error: `当前状态 ${job.status} 不可发布` })

      const published = await dependencies.publish(article, id)
      return res.status(200).json({ result: { status: 'published', ...published } })
    }

    return res.status(400).json({ error: '未知操作' })
  }
}

export default createContentJobDetailHandler()