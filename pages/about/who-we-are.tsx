import type { GetStaticProps } from 'next'
import AboutPageLayout from '@/components/about/AboutPageLayout';
import { SiteImage } from '@/components/SiteImage';
import { getStaticPageData, staticPageDefaults, type StaticPageData } from '@/lib/content/static-page-data';
import { getPublicSettings, type PublicSettings } from '@/lib/site-settings';

export default function WhoWeArePage({ data, settings }: { data?: StaticPageData; settings?: PublicSettings }) {
  return <AboutPageLayout title="Who We Are" description="了解中国重型汽车集团的发展历程、商用车品牌、研发制造能力与全球市场布局。" path="/about/who-we-are" seo={data?.seo} hero={data?.hero ?? staticPageDefaults['about/who-we-are'].hero} blocks={data?.blocks} settings={settings} gallery={[{ src: '/images/reference/Company-Profile-1.webp', alt: '中国重汽商用车产品线' }, { src: '/images/reference/Company-Profile-2.webp', alt: '中国重汽商用车制造' }, { src: '/images/reference/Company-Profile-3.webp', alt: '中国重汽商用车运营' }]}><section className="grid items-center gap-10 lg:grid-cols-2"><div><h2 className="text-3xl font-extrabold text-[var(--color-ink)]">中国重汽简介</h2><p className="mt-5 leading-8 text-[var(--color-steel)]">中国重汽前身始建于1930年，是中国重型汽车工业的重要开创者。黄河、豪沃HOWO和汕德卡SITRAK等品牌构成其商用车产品体系。</p><p className="mt-4 leading-8 text-[var(--color-steel)]">中国重汽长期开展商用车研发、制造与销售，产品覆盖重卡、轻型商用车、专用车及关键总成和零部件，并面向全球市场持续推进产品与制造能力建设。</p></div><div className="relative aspect-[4/3] overflow-hidden bg-[var(--industrial-surface)]"><SiteImage src="/images/reference/about-SINOTRUK.webp" alt="中国重汽商用车制造基地" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" /></div></section></AboutPageLayout>;
}

export const getStaticProps: GetStaticProps<{ data: StaticPageData; settings: PublicSettings }> = async () => {
  const [data, settings] = await Promise.all([getStaticPageData('about/who-we-are'), getPublicSettings()])
  return { props: { data, settings }, revalidate: 300 }
}
