import { prisma } from '@/lib/db'
import { applySeoConfig } from '@/lib/seo/config'

export type PublicSettings = {
  siteName: string
  siteDescription: string
  contact: { phone: string; email: string; address: string }
  social: { facebook: string; twitter: string; linkedin: string; youtube: string; whatsapp: string; wechat: string }
}

export const SITE_SETTING_KEYS = [
  'site_name', 'site_description', 'seo_site_name',
  'seo_site_url', 'seo_default_share_image', 'seo_default_locale',
  'contact_phone', 'contact_email', 'contact_address',
  'social_facebook', 'social_twitter', 'social_linkedin', 'social_youtube', 'social_whatsapp', 'social_wechat',
] as const

const DEFAULTS: PublicSettings = {
  siteName: 'SINOTRUK TEAM',
  siteDescription: 'SINOTRUK International Trade',
  contact: {
    phone: '+86-531-85588888',
    email: 'info@sinotrukteam.com',
    address: 'No. 777 Hua\'ao Road, High-tech Zone, Jinan, Shandong, China',
  },
  social: { facebook: '', twitter: '', linkedin: '', youtube: '', whatsapp: '', wechat: '' },
}

let cache: PublicSettings = DEFAULTS
let lastLoaded = 0
const TTL_MS = 30_000

export async function getPublicSettings(): Promise<PublicSettings> {
  if (Date.now() - lastLoaded < TTL_MS) return cache
  lastLoaded = Date.now()
  try {
    const rows = await prisma.setting.findMany({ where: { key: { in: [...SITE_SETTING_KEYS] } } })
    const map: Record<string, string> = {}
    for (const row of rows) map[row.key] = row.value || ''
    cache = {
      siteName: map.site_name || map.seo_site_name || DEFAULTS.siteName,
      siteDescription: map.site_description || DEFAULTS.siteDescription,
      contact: {
        phone: map.contact_phone || DEFAULTS.contact.phone,
        email: map.contact_email || DEFAULTS.contact.email,
        address: map.contact_address || DEFAULTS.contact.address,
      },
      social: {
        facebook: map.social_facebook || '',
        twitter: map.social_twitter || '',
        linkedin: map.social_linkedin || '',
        youtube: map.social_youtube || '',
        whatsapp: map.social_whatsapp || '',
        wechat: map.social_wechat || '',
      },
    }
    applySeoConfig({
      siteName: map.seo_site_name || 'SINOTRUK TEAM',
      siteUrl: map.seo_site_url || '',
      defaultShareImage: map.seo_default_share_image || '/images/products/Heavy-Truck.webp',
      defaultLocale: map.seo_default_locale || 'en',
    })
  } catch {
  }
  return cache
}

export function resetPublicSettingsCache(): void {
  lastLoaded = 0
}
