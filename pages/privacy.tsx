import Link from 'next/link'
import type { GetStaticProps } from 'next'
import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import PageHero from '@/components/layout/PageHero'
import PageBlocks from '@/components/content/PageBlocks'
import { SeoHead } from '@/components/seo/SeoHead'
import { getStaticPageData, staticPageDefaults, type StaticPageData } from '@/lib/content/static-page-data'
import { getPublicSettings, type PublicSettings } from '@/lib/site-settings'

export default function PrivacyPage({ data, settings }: { data?: StaticPageData; settings?: PublicSettings }) {
  const hero = data?.hero ?? staticPageDefaults.privacy.hero
  const blocks = data?.blocks ?? staticPageDefaults.privacy.blocks
  return <div className="industrial-page">
    <SeoHead input={data?.seo ?? { path: '/privacy', pageType: 'website', name: 'Privacy Notice', description: 'How SINOTRUK TEAM handles information submitted through product, parts and RFQ enquiries.' }} />
    <Header />
    <main id="main" className="pt-16 lg:pt-[72px]">
      <PageHero eyebrow={hero.eyebrow} title={hero.title} description={hero.description} image={hero.image} />
      <article aria-label="Privacy notice document" className="mx-auto my-14 max-w-3xl border-t border-[var(--industrial-accent)] bg-[var(--industrial-surface)] px-6 py-10 sm:px-10 lg:my-20">
        <PageBlocks blocks={blocks} />
        <Link href="/contact" className="industrial-home-text-link mt-10">Return to RFQ</Link>
      </article>
    </main>
    <Footer settings={settings} />
  </div>
}

export const getStaticProps: GetStaticProps<{ data: StaticPageData; settings: PublicSettings }> = async () => {
  const [data, settings] = await Promise.all([getStaticPageData('privacy'), getPublicSettings()])
  return { props: { data, settings }, revalidate: 300 }
}
