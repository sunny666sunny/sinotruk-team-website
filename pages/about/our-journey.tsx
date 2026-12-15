import type { GetStaticProps } from 'next'
import AboutPageLayout from '@/components/about/AboutPageLayout';
import { getStaticPageData, staticPageDefaults, type StaticPageData } from '@/lib/content/static-page-data';
import { getPublicSettings, type PublicSettings } from '@/lib/site-settings';

const journeyImages = [
  { src: '/images/reference/h1.webp', alt: 'Early vehicle workshop in Jinan', label: '1930 · The starting point in Jinan', description: 'More than thirty workers formed an automobile repair group in Jinan, establishing the industrial roots of the organisation that would become SINOTRUK.' },
  { src: '/images/reference/h2.webp', alt: 'Early Huanghe truck from the Jinan vehicle plant', label: '1935 · Jinan Vehicle Works', description: 'The first vehicle works was reorganised and renamed Jinan Vehicle Works, creating a more formal base for vehicle manufacturing.' },
  { src: '/images/reference/h3.webp', alt: 'Early Jinan automobile manufacturing facility', label: '1958 · Jinan Automobile Manufacturing Plant', description: 'The organisation adopted the name Jinan Automobile Manufacturing Plant as its vehicle production activities entered a new stage.' },
  { src: '/images/reference/h4.webp', alt: 'Huanghe JN150 heavy truck', label: '1960 · China’s first heavy truck', description: 'The Huanghe JN150 eight-ton truck was successfully developed, ending the period when China could not produce heavy-duty trucks.' },
  { src: '/images/reference/h5.webp', alt: 'Early heavy-duty off-road vehicle', label: '1970 · Domestic off-road capability', description: 'The team developed an 8×8 independent-suspension military medium-duty off-road vehicle using domestically produced materials.' },
  { src: '/images/reference/h6.webp', alt: 'Steyr heavy truck technology project', label: '1983 · Steyr technology introduced', description: 'The China Heavy-Duty Vehicle Industry Joint Venture was established and signed a technology-transfer agreement for the Steyr 91 series.' },
  { src: '/images/reference/h7.webp', alt: 'Huanghe JN162 heavy truck', label: '1984 · The JN162 enters testing', description: 'The ten-ton Huanghe JN162 cargo truck was successfully developed and passed national technical appraisal.' },
  { src: '/images/reference/h8.webp', alt: 'Locally produced Steyr heavy truck', label: '1989 · Localised Steyr production', description: 'The first fully domestic Steyr vehicle rolled off the production line, marking a major step in local manufacturing capability.' },
  { src: '/images/reference/h9.webp', alt: 'HOWO heavy truck', label: '2004 · HOWO is launched', description: 'The HOWO heavy-truck series came off the line, bringing China’s heavy-truck vehicle technology closer to international standards.' },
  { src: '/images/reference/h10.webp', alt: 'HOWO-A7 heavy truck', label: '2008 · HOWO-A7 reaches the market', description: 'The HOWO-A7 was introduced as a high-end heavy truck built around the group’s technology-leading strategy.' },
  { src: '/images/reference/h11.webp', alt: 'HOWO T7H heavy truck', label: '2013 · T7H combines global technology', description: 'The HOWO T7H series entered the market with a MAN technology platform and an independent product-development foundation.' },
  { src: '/images/reference/h12.webp', alt: 'Intelligent heavy truck prototype', label: '2016 · Intelligent heavy trucks', description: 'SINOTRUK introduced its first intelligent heavy truck, opening a new chapter in connected and assisted commercial-vehicle development.' },
  { src: '/images/reference/h13.webp', alt: 'HOWO heavy truck customer fleet', label: '2017 · HOWO passes one million vehicles', description: 'HOWO cumulative sales exceeded one million vehicles, while long-distance customer use highlighted the durability of the product range.' },
  { src: '/images/reference/h14.webp', alt: 'Electric autonomous container truck', label: '2018 · Electric autonomy at Tianjin Port', description: 'The HOWO-T5G electric autonomous container truck entered trial operation at Tianjin Port at the L4 development stage.' },
  { src: '/images/reference/h15.webp', alt: 'New-generation Huanghe heavy truck', label: '2020 · A new-generation Huanghe', description: 'A new-generation Huanghe heavy truck was unveiled in Jinan, carrying the classic brand into a new phase of forward product development.' },
];

export default function OurJourneyPage({ data, settings }: { data?: StaticPageData; settings?: PublicSettings }) {
  return <AboutPageLayout title="Our Journey" description="A visual timeline of product and manufacturing development." path="/about/our-journey" seo={data?.seo} hero={data?.hero ?? staticPageDefaults['about/our-journey'].hero} blocks={data?.blocks} settings={settings} gallery={journeyImages}><section className="max-w-3xl"><h2 className="text-3xl font-extrabold text-[var(--color-ink)]">The development journey of SINOTRUK</h2></section></AboutPageLayout>;
}

export const getStaticProps: GetStaticProps<{ data: StaticPageData; settings: PublicSettings }> = async () => {
  const [data, settings] = await Promise.all([getStaticPageData('about/our-journey'), getPublicSettings()])
  return { props: { data, settings }, revalidate: 300 }
}
