import type { GetServerSideProps } from 'next'
import { prisma } from '@/lib/db'
import { absoluteUrl } from '@/lib/seo/site-url'
import { canonicalProductEntries, renderSitemap } from '@/lib/seo/sitemap'
import { productPublicPath } from '@/lib/content/mutation-effects'
import { staticPageIds } from '@/lib/content/static-page-data'
import { productCategories } from '@/data/siteConfig'

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  // 以下路径已在静态入口中声明，避免与导入的静态页 PageContent 记录重复收录
  const staticEntries = new Set(['/', '/products', '/parts', '/news', '/about', '/service', '/contact', '/video', '/about/who-we-are', '/about/our-journey', '/about/our-facilities'])
  const seededStaticIds = staticPageIds.filter((id) => staticEntries.has(`/${id}`))
  const [products, parts, news, pages] = await Promise.all([
    prisma.product.findMany({ where: { isActive: true }, select: { id: true, name: true, specifications: true, categoryId: true, subcategoryId: true, updatedAt: true } }),
    prisma.part.findMany({ where: { isActive: true }, select: { id: true, updatedAt: true } }),
    prisma.news.findMany({ where: { isPublished: true }, select: { slug: true, updatedAt: true } }),
    prisma.pageContent.findMany({ where: { status: 'published', noindex: false, id: { notIn: seededStaticIds } }, select: { id: true, updatedAt: true } }),
  ])
  const entries = [
    '/', '/products', '/parts', '/news', '/about', '/service', '/contact', '/video', '/about/who-we-are', '/about/our-journey', '/about/our-facilities',
    ...productCategories.flatMap((category) => [
      `/products/${category.id}`,
      ...category.subcategories.map((sub) => `/products/${category.id}/${sub.id}`),
    ]),
    ...canonicalProductEntries(products).map((item) => ({ url: productPublicPath(item.categoryId, item.subcategoryId, item.id), lastModified: item.updatedAt })),
    ...parts.map((item) => ({ url: `/parts/${item.id.replace(/^part-/, '')}`, lastModified: item.updatedAt })),
    ...news.map((item) => ({ url: `/news/${item.slug}`, lastModified: item.updatedAt })),
    ...pages.map((item) => ({ url: `/${item.id}`, lastModified: item.updatedAt })),
  ].map((item) => typeof item === 'string' ? { url: absoluteUrl(item) } : { ...item, url: absoluteUrl(item.url) })
  res.setHeader('Content-Type', 'text/xml; charset=utf-8')
  res.write(renderSitemap(entries))
  res.end()
  return { props: {} }
}

export default function Sitemap() { return null }
