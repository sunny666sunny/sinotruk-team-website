import { prisma } from '@/lib/db'

export type SeoGlobalConfig = {
  siteName: string
  siteUrl: string
  defaultShareImage: string
  defaultLocale: string
}

const DEFAULTS: SeoGlobalConfig = {
  siteName: 'SINOTRUK TEAM',
  siteUrl: process.env.SITE_URL || '',
  defaultShareImage: '/images/products/Heavy-Truck.webp',
  defaultLocale: 'en',
}

/** Setting 表 key -> SeoGlobalConfig 字段映射 */
export const SEO_CONFIG_KEYS = {
  seo_site_name: 'siteName',
  seo_site_url: 'siteUrl',
  seo_default_share_image: 'defaultShareImage',
  seo_default_locale: 'defaultLocale',
} as const

let cache: SeoGlobalConfig = { ...DEFAULTS }
let lastLoaded = 0
const TTL_MS = 30_000

/** 同步读取当前生效配置（未加载时返回默认值，保证纯函数可用） */
export function getSeoConfig(): SeoGlobalConfig {
  return cache
}

/** 按 TTL 从数据库加载全局配置（构建 / 渲染入口调用，避免每次渲染查询） */
export async function loadSeoConfig(): Promise<SeoGlobalConfig> {
  if (Date.now() - lastLoaded < TTL_MS) return cache
  lastLoaded = Date.now()
  try {
    const rows = await prisma.setting.findMany({ where: { key: { in: Object.keys(SEO_CONFIG_KEYS) } } })
    cache = { ...DEFAULTS }
    for (const row of rows) {
      const field = SEO_CONFIG_KEYS[row.key as keyof typeof SEO_CONFIG_KEYS]
      if (field && row.value) (cache as Record<string, string>)[field] = row.value
    }
  } catch {
    /* 数据库不可用时回退到默认值 */
  }
  return cache
}

/** 保存后同步更新进程内缓存，保证即时生效 */
export function applySeoConfig(partial: Partial<SeoGlobalConfig>): SeoGlobalConfig {
  cache = { ...cache, ...partial }
  lastLoaded = Date.now()
  return cache
}

export function resetSeoConfigCache(): void {
  lastLoaded = 0
  cache = { ...DEFAULTS }
}
