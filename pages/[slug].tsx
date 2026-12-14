import Link from 'next/link'
import type { GetStaticPaths, GetStaticProps } from 'next'
import { ChevronRight } from 'lucide-react'
import Footer from '@/components/layout/Footer'
import Header from '@/components/layout/Header'
import PageHero from '@/components/layout/PageHero'
import PageBlocks from '@/components/content/PageBlocks'
import { SeoHead } from '@/components/seo/SeoHead'
import { prisma } from '@/lib/db'
import { parsePageContent, type ContentBlock } from '@/lib/content/page-blocks'
import { staticPageIds } from '@/lib/content/static-page-data'
import { getPublicSettings, type PublicSettings } from '@/lib/site-settings'

type ContentPageProps = {
  page: {
    id: string
    title: string
    content: string
    seoTitle?: string | null
    seoDescription?: string | null
    seoKeywords?: string | null
    canonical?: string | null
    ogTitle?: string | null
    ogDescription?: string | null
    ogImage?: string | null
    noindex: boolean
  }
  settings?: PublicSettings
}

export default function ContentPage({ page, settings }: ContentPageProps) {
  const blocks = parsePageContent(page.content)
  const hero = blocks.find((block): block is Extract<ContentBlock, { type: 'hero' }> => block.type === 'hero')
  const bodyBlocks = blocks.filter((block) => block.type !== 'hero')

  return <div className="industrial-page">
    <SeoHead input={{
      path: `/${page.id}`,
      pageType: 'website',
      name: page.seoTitle || page.title,
      description: page.seoDescription || undefined,
      image: page.ogImage || undefined,
      noIndex: page.noindex,
      override: { title: page.seoTitle, description: page.seoDescription, keywords: page.seoKeywords, canonical: page.canonical, ogTitle: page.ogTitle, ogDescription: page.ogDescription, ogImage: page.ogImage },
      breadcrumbs: [{ name: 'Home', path: '/' }, { name: page.title, path: `/${page.id}` }],
    }} />
    <Header />
    <main id="main" className="flex-grow pt-16 lg:pt-[72px]">
      {hero
        ? <PageHero eyebrow={hero.eyebrow} title={hero.title} description={hero.description} image={hero.image || '/images/products/Heavy-Truck.webp'} />
        : <PageHero eyebrow="SINOTRUK TEAM" title={page.title} description={page.seoDescription || ''} />}
      {bodyBlocks.length > 0 && <section className="py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"><PageBlocks blocks={bodyBlocks} /></div>
      </section>}
      {blocks.length > 0 && <div className="mx-auto max-w-7xl px-4 pb-14 pt-8 sm:px-6 lg:px-8"><Link href="/" className="industrial-home-text-link inline-flex items-center gap-2"><ChevronRight className="h-4 w-4 rotate-180" /> Back to home</Link></div>}
    </main>
    <Footer settings={settings} />
  </div>
}

export const getStaticPaths: GetStaticPaths = async () => {
  const rows = await prisma.pageContent.findMany({ where: { status: 'published', id: { notIn: staticPageIds } }, select: { id: true } })
  return { paths: rows.map((row) => ({ params: { slug: row.id } })), fallback: 'blocking' }
}

export const getStaticProps: GetStaticProps<ContentPageProps> = async ({ params }) => {
  const slug = String(params?.slug || '')
  const [page, settings] = await Promise.all([
    prisma.pageContent.findFirst({ where: { id: slug, status: 'published' } }),
    getPublicSettings(),
  ])
  if (!page) return { notFound: true }
  return {
    props: {
      page: {
        id: page.id, title: page.title, content: page.content,
        seoTitle: page.seoTitle, seoDescription: page.seoDescription,
        seoKeywords: page.seoKeywords, canonical: page.canonical,
        ogTitle: page.ogTitle, ogDescription: page.ogDescription,
        ogImage: page.ogImage, noindex: page.noindex,
      },
      settings,
    },
  }
}
