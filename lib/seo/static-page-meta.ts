import { getSeoOverride } from '@/lib/content/repository'
import { loadSeoConfig } from './config'
import type { SeoInput, SeoOverride } from '@/lib/seo/types'

export async function staticPageSeoInput(
  path: string,
  defaults: Pick<SeoInput, 'pageType' | 'name' | 'description'>,
): Promise<SeoInput> {
  await loadSeoConfig()
  const meta = await getSeoOverride(path)
  const override: SeoOverride = {
    ...(meta?.title ? { title: meta.title } : {}),
    ...(meta?.description ? { description: meta.description } : {}),
    ...(meta?.keywords ? { keywords: meta.keywords } : {}),
    ...(meta?.ogTitle ? { ogTitle: meta.ogTitle } : {}),
    ...(meta?.ogDescription ? { ogDescription: meta.ogDescription } : {}),
    ...(meta?.ogImage ? { ogImage: meta.ogImage } : {}),
    ...(meta?.canonical ? { canonical: meta.canonical } : {}),
  }
  return { path, pageType: defaults.pageType, name: defaults.name, description: defaults.description, override }
}
