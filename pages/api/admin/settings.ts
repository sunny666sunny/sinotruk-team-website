import type { NextApiRequest, NextApiResponse } from 'next'
import { getAdminSession } from '@/lib/security/api-auth'
import { prisma } from '@/lib/db'
import { afterContentMutation } from '@/lib/content/mutation-effects'
import { resetPublicSettingsCache } from '@/lib/site-settings'

type SettingsDependencies = {
  getAdminSession: typeof getAdminSession
  prisma: any
  afterContentMutation: typeof afterContentMutation
  resetPublicSettingsCache: typeof resetPublicSettingsCache
}

export function createSettingsHandler(overrides: Partial<SettingsDependencies> = {}) {
  const dependencies: SettingsDependencies = { getAdminSession, prisma, afterContentMutation, resetPublicSettingsCache, ...overrides }

  return async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (!dependencies.getAdminSession(req)) return res.status(401).json({ error: 'Unauthorized' })

    switch (req.method) {
      case 'GET': {
        const settings = await dependencies.prisma.setting.findMany()
        return res.status(200).json({ settings })
      }

      case 'PUT': {
        const { settings } = req.body
        if (!Array.isArray(settings)) return res.status(400).json({ error: 'settings 必须是 {key, value} 数组' })
        for (const item of settings) {
          if (!item || typeof item !== 'object') continue
          const { key, value } = item as { key?: string; value?: string }
          if (typeof key !== 'string' || !key) continue
          await dependencies.prisma.setting.upsert({
            where: { key },
            create: { key, value: String(value ?? '') },
            update: { value: String(value ?? '') },
          })
        }
        const updated = await dependencies.prisma.setting.findMany()
        dependencies.resetPublicSettingsCache()
        await dependencies.afterContentMutation(res, ['/'])
        return res.status(200).json({ settings: updated })
      }

      default:
        return res.status(405).json({ error: 'Method not allowed' })
    }
  }
}

export default createSettingsHandler()