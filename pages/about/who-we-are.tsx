import type { GetStaticProps } from 'next'
import AboutPageLayout from '@/components/about/AboutPageLayout';
import { SiteImage } from '@/components/SiteImage';
import { getStaticPageData, staticPageDefaults, type StaticPageData } from '@/lib/content/static-page-data';
import { getPublicSettings, type PublicSettings } from '@/lib/site-settings';

export default function WhoWeArePage({ data, settings }: { data?: StaticPageData; settings?: PublicSettings }) {
  return <AboutPageLayout title="Who We Are" description="SINOTRUK company profile: heritage since 1930, HOWO, SITRAK and Huanghe brands, R&D and manufacturing capabilities, and global market reach." path="/about/who-we-are" seo={data?.seo} hero={data?.hero ?? staticPageDefaults['about/who-we-are'].hero} blocks={data?.blocks} settings={settings} gallery={[{ src: '/images/reference/Company-Profile-1.webp', alt: 'SINOTRUK commercial vehicle product line' }, { src: '/images/reference/Company-Profile-2.webp', alt: 'SINOTRUK commercial vehicle manufacturing' }, { src: '/images/reference/Company-Profile-3.webp', alt: 'SINOTRUK commercial vehicle operations' }]}><section className="grid items-center gap-10 lg:grid-cols-2"><div><h2 className="text-3xl font-extrabold text-[var(--color-ink)]">About SINOTRUK</h2><p className="mt-5 leading-8 text-[var(--color-steel)]">SINOTRUK traces its roots to 1930 and stands as a pioneer of China's heavy-duty truck industry. The Huanghe, HOWO and SITRAK brands form its commercial-vehicle product range.</p><p className="mt-4 leading-8 text-[var(--color-steel)]">The company focuses on the R&D, manufacturing and sale of commercial vehicles, covering heavy trucks, light commercial vehicles, special vehicles and key powertrain components, with products serving customers in more than 110 countries and regions.</p></div><div className="relative aspect-[4/3] overflow-hidden bg-[var(--industrial-surface)]"><SiteImage src="/images/reference/about-SINOTRUK.webp" alt="SINOTRUK commercial vehicle manufacturing base" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" /></div></section></AboutPageLayout>;
}

export const getStaticProps: GetStaticProps<{ data: StaticPageData; settings: PublicSettings }> = async () => {
  const [data, settings] = await Promise.all([getStaticPageData('about/who-we-are'), getPublicSettings()])
  return { props: { data, settings }, revalidate: 300 }
}
