import type { NextApiRequest, NextApiResponse } from 'next'
import { getAdminSession } from '@/lib/security/api-auth'
import { prisma } from '@/lib/db'
import { fetchSourceDocument } from '@/lib/content-automation/feed'
import { extractFactPacket } from '@/lib/content-automation/extract'
import { buildEditorialPrompt } from '@/lib/content-automation/generate'
import { completeJson } from '@/lib/ai/glm'
import { defaultSaveDraft, generateDraftFromJob } from '@/lib/content-automation/generate-draft'

type Dependencies = {
  getAdminSession: typeof getAdminSession
  run: typeof generateDraftFromJob
}

export function createContentGenerateHandler(overrides: Partial<Dependencies> = {}) {
  const dependencies: Dependencies = { getAdminSession, run: generateDraftFromJob, ...overrides }

  return async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (!dependencies.getAdminSession(req)) return res.status(401).json({ error: 'Unauthorized' })
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
    const jobId = String(req.body?.jobId || '').trim()
    if (!jobId) return res.status(400).json({ error: '缺少 jobId' })

    const result = await dependencies.run(jobId, {
      getJob: async (id) => prisma.contentJob.findUnique({ where: { id } }),
      setJobStatus: async (id, status, meta = {}) => prisma.contentJob.update({
        where: { id },
        data: {
          status,
          errorStage: meta.errorStage ?? null,
          errorMessage: meta.errorMessage ?? null,
          publishedAt: meta.publishedAt ?? null,
          ...(meta.generatedPayload !== undefined && { generatedPayload: meta.generatedPayload }),
        },
      }),
      fetchSourceDocument,
      extractFactPacket,
      buildPrompt: buildEditorialPrompt,
      completeJson,
      saveDraft: defaultSaveDraft,
    })

    return res.status(result.status === 'draft' ? 201 : 200).json({ result })
  }
}

export default createContentGenerateHandler()