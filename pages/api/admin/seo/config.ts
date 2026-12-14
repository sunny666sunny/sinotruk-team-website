import type { NextApiRequest, NextApiResponse } from 'next'
import { getAdminSession } from '@/lib/security/api-auth'
import { prisma } from '@/lib/db'
import { afterContentMutation } from '@/lib/content/mutation-effects'
import { SEO_CONFIG_KEYS, getSeoConfig, loadSeoConfig, applySeoConfig, type SeoGlobalConfig } from '@/lib/seo/config'
import { getAllPublicPaths } from '@/lib/seo/public-paths'

type Dependencies = {
  getAdminSession: typeof getAdminSession
  prisma: any
  afterContentMutation: typeof afterContentMutation
  getAllPublicPaths: typeof getAllPublicPaths
}

export function createSeoConfigHandler(overrides: Partial<Dependencies> = {}) {
  const dependencies: Dependencies = { getAdminSession, prisma, afterContentMutation, getAllPublicPaths, ...overrides }

  return async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (!dependencies.getAdminSession(req)) return res.status(401).json({ error: 'Unauthorized' })

    switch (req.method) {
      case 'GET': {
        await loadSeoConfig()
        const rows = await dependencies.prisma.setting.findMany({ where: { key: { in: Object.keys(SEO_CONFIG_KEYS) } } })
        const db: Record<string, string> = {}
        for (const row of rows) {
          const field = SEO_CONFIG_KEYS[row.key as keyof typeof SEO_CONFIG_KEYS]
          if (field) db[field] = row.value
        }
        return res.status(200).json({ config: { ...getSeoConfig(), ...db } })
      }

      case 'PUT': {
        const { siteName, siteUrl, defaultShareImage, defaultLocale } = req.body || {}
        const partial: Partial<SeoGlobalConfig> = {}
        if (siteName !== undefined) partial.siteName = String(siteName).trim() || 'SINOTRUK TEAM'
        if (siteUrl !== undefined) partial.siteUrl = String(siteUrl).trim()
        if (defaultShareImage !== undefined) partial.defaultShareImage = String(defaultShareImage).trim() || '/images/products/Heavy-Truck.webp'
        if (defaultLocale !== undefined) partial.defaultLocale = String(defaultLocale).trim() || 'en'

        for (const [dbKey, field] of Object.entries(SEO_CONFIG_KEYS) as [string, keyof SeoGlobalConfig][]) {
          const value = partial[field]
          if (value === undefined) continue
          await dependencies.prisma.setting.upsert({
            where: { key: dbKey },
            create: { key: dbKey, value },
            update: { value },
          })
        }

        applySeoConfig(partial)
        const paths = await dependencies.getAllPublicPaths()
        await dependencies.afterContentMutation(res, paths)
        return res.status(200).json({ config: getSeoConfig() })
      }

      default:
        return res.status(405).json({ error: 'Method not allowed' })
    }
  }
}

export default createSeoConfigHandler()
