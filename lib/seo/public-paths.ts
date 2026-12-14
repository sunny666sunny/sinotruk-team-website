import { prisma } from '@/lib/db'
import { productPublicPath } from '@/lib/content/mutation-effects'
import { productCategories } from '@/data/siteConfig'

/** 枚举全部公开页面路径，用于全局配置变更后触发 ISR 重新生成。 */
export async function getAllPublicPaths(): Promise<string[]> {
  const [products, parts, news, pages, metas] = await Promise.all([
    prisma.product.findMany({ where: { isActive: true }, select: { id: true, categoryId: true, subcategoryId: true } }),
    prisma.part.findMany({ where: { isActive: true }, select: { id: true } }),
    prisma.news.findMany({ where: { isPublished: true }, select: { slug: true } }),
    prisma.pageContent.findMany({ where: { status: 'published' }, select: { id: true } }),
    prisma.seoMeta.findMany({ select: { path: true } }),
  ])
  const paths = new Set<string>(['/', '/products', '/parts', '/news', '/about', '/service', '/contact'])
  for (const category of productCategories) paths.add(`/products/${category.id}`)
  for (const product of products) paths.add(productPublicPath(product.categoryId, product.subcategoryId, product.id))
  for (const part of parts) paths.add(`/parts/${part.id.replace(/^part-/, '')}`)
  for (const item of news) paths.add(`/news/${item.slug}`)
  for (const page of pages) paths.add(`/${page.id}`)
  for (const meta of metas) paths.add(meta.path)
  return [...paths]
}
