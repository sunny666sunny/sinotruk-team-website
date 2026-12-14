import type { NextApiRequest, NextApiResponse } from 'next'
import formidable from 'formidable'
import { copyFile, mkdir, readFile, rename, unlink } from 'node:fs/promises'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { getAdminSession } from '@/lib/security/api-auth'
import { prisma } from '@/lib/db'
import { extensionForImageMime, isAllowedImageMime, matchesImageSignature } from '@/lib/security/uploads'

export const config = { api: { bodyParser: false } }

type UploadDependencies = {
  getAdminSession: typeof getAdminSession
  prisma: any
  parseForm: (req: NextApiRequest) => Promise<any>
  readFile: typeof readFile
  mkdir: typeof mkdir
  rename: typeof rename
  copyFile: typeof copyFile
  unlink: typeof unlink
}

const parseForm: UploadDependencies['parseForm'] = (req) => formidable({ maxFiles: 1, maxFileSize: 8 * 1024 * 1024, allowEmptyFiles: false, multiples: false }).parse(req)

export function createUploadHandler(overrides: Partial<UploadDependencies> = {}) {
  const dependencies: UploadDependencies = { getAdminSession, prisma, parseForm, readFile, mkdir, rename, copyFile, unlink, ...overrides }

  return async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
    if (!dependencies.getAdminSession(req)) return res.status(401).json({ error: 'Unauthorized' })
    let movedPath: string | null = null
    try {
      const [fields, files] = await dependencies.parseForm(req)
      const file = Array.isArray(files.file) ? files.file[0] : files.file
      if (!file || !isAllowedImageMime(file.mimetype)) return res.status(400).json({ error: 'Invalid image type' })
      const bytes = await dependencies.readFile(file.filepath)
      if (!matchesImageSignature(bytes, file.mimetype)) return res.status(400).json({ error: 'Invalid image content' })
      const ext = extensionForImageMime(file.mimetype)
      if (!ext) return res.status(400).json({ error: 'Unsupported image format' })
      const directory = path.join(process.cwd(), 'public', 'uploads')
      await dependencies.mkdir(directory, { recursive: true })
      const filename = `${Date.now()}-${randomUUID()}.${ext}`
      movedPath = path.join(directory, filename)
      try {
        await dependencies.rename(file.filepath, movedPath)
      } catch (error) {
        if (!(error && typeof error === 'object' && 'code' in error && (error as { code?: string }).code === 'EXDEV')) throw error
        await dependencies.copyFile(file.filepath, movedPath)
        await dependencies.unlink(file.filepath)
      }
      const url = `/uploads/${filename}`
      const alt = Array.isArray(fields.alt) ? fields.alt[0] : fields.alt
      const media = await dependencies.prisma.media.create({
        data: {
          filename,
          originalName: file.originalFilename || filename,
          mimeType: file.mimetype || 'application/octet-stream',
          size: file.size,
          path: url,
          ...(typeof alt === 'string' && alt.trim() ? { alt: alt.trim() } : {}),
        },
      })
      movedPath = null
      return res.status(201).json({ url, media })
    } catch (error) {
      if (movedPath) await dependencies.unlink(movedPath).catch(() => undefined)
      const message = error instanceof Error ? error.message : 'Upload failed'
      return res.status(400).json({ error: message.includes('maxFileSize') ? '图片大小不能超过 8MB' : 'Upload failed' })
    }
  }
}

export default createUploadHandler()