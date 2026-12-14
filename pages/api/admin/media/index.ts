import type { NextApiRequest, NextApiResponse } from 'next'
import { getAdminSession } from '@/lib/security/api-auth'
import { prisma } from '@/lib/db'
import { createUploadHandler } from '../upload'

export const config = { api: { bodyParser: false } }

type MediaDependencies = {
  getAdminSession: typeof getAdminSession
  prisma: any
  uploadHandler: (req: NextApiRequest, res: NextApiResponse) => Promise<void>
}

export function createMediaHandler(overrides: Partial<MediaDependencies> = {}) {
  const dependencies: MediaDependencies = {
    getAdminSession,
    prisma,
    uploadHandler: createUploadHandler({ getAdminSession, prisma }),
    ...overrides,
  }

  return async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (!dependencies.getAdminSession(req)) return res.status(401).json({ error: 'Unauthorized' })

    switch (req.method) {
      case 'GET': {
        const page = Math.max(1, Number(req.query.page) || 1)
        const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50))
        const [rows, total] = await Promise.all([
          dependencies.prisma.media.findMany({ orderBy: { createdAt: 'desc' }, skip: (page - 1) * limit, take: limit }),
          dependencies.prisma.media.count(),
        ])
        return res.status(200).json({ media: rows, total, totalPages: Math.max(1, Math.ceil(total / limit)), page })
      }

      case 'POST':
        return dependencies.uploadHandler(req, res)

      default:
        return res.status(405).json({ error: 'Method not allowed' })
    }
  }
}

export default createMediaHandler()