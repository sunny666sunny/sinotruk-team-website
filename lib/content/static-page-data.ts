import { prisma } from '../db'
import { parsePageContent, type ContentBlock } from './page-blocks'
import { staticPageSeoInput } from '../seo/static-page-meta'
import type { SeoInput, SeoPageType } from '../seo/types'

export type StaticPageHero = { eyebrow: string; title: string; description: string; image: string }

export type StaticPageData = { hero: StaticPageHero; blocks: ContentBlock[]; seo: SeoInput }

type StaticPageDefault = {
  hero: StaticPageHero
  blocks: ContentBlock[]
  seo: { pageType: SeoPageType; name: string; description: string }
}

/**
 * 现有前端静态页面的默认内容（hero + 正文区块 + SEO 默认值）。
 * 页面管理后台写入 PageContent 后可覆盖这些默认值，未配置时前端回退到此默认内容。
 */
export const staticPageDefaults: Record<string, StaticPageDefault> = {
  about: {
    hero: { eyebrow: 'About Us', title: 'About SINOTRUK', description: 'Learn about China National Heavy Duty Truck Group, its commercial-vehicle brands, manufacturing heritage and product-development capabilities.', image: '/images/reference/about-SINOTRUK.webp' },
    blocks: [],
    seo: { pageType: 'website', name: 'About SINOTRUK', description: 'Learn about China National Heavy Duty Truck Group, its commercial-vehicle brands, manufacturing heritage and product-development capabilities.' },
  },
  service: {
    hero: { eyebrow: 'Service', title: 'Service information', description: 'Find service, maintenance and parts-support information for commercial-truck operations.', image: '/images/reference/banner-ser.webp' },
    blocks: [],
    seo: { pageType: 'website', name: 'Service', description: 'Explore after-sales service, service broadcast and maintenance-manual information for SINOTRUK commercial vehicles.' },
  },
  contact: {
    hero: { eyebrow: 'Procurement enquiry', title: 'Prepare a clear truck or parts RFQ.', description: 'Tell us what you need, where it will operate and where it needs to go. We will review suitable configurations or compatibility questions.', image: '/images/reference/banner-ser.webp' },
    blocks: [],
    seo: { pageType: 'website', name: 'Request a Truck or Parts RFQ', description: 'Send your truck or parts requirements, shortlisted items, destination details and compatibility information to SINOTRUK TEAM.' },
  },
  terms: {
    hero: { eyebrow: 'Legal', title: 'Website terms', description: 'Terms for using the SINOTRUK TEAM catalogue, parts records and RFQ service.', image: '/images/products/Heavy-Truck.webp' },
    blocks: [
      { type: 'heading', text: 'Catalogue information' },
      { type: 'paragraph', text: 'Catalogue descriptions and specifications are provided as available reference information. Confirm configuration, compatibility, availability, commercial terms and shipment details for each enquiry.' },
      { type: 'heading', text: 'Commercial confirmation' },
      { type: 'paragraph', text: 'This website does not publish binding prices or make delivery, compatibility or stock guarantees. Parts compatibility may require a truck model or VIN.' },
      { type: 'heading', text: 'Content use' },
      { type: 'paragraph', text: 'Content may not be reused without permission. These terms may be updated as the site evolves.' },
    ],
    seo: { pageType: 'website', name: 'Website Terms', description: 'Terms for using the SINOTRUK TEAM catalogue, parts records and RFQ service.' },
  },
  privacy: {
    hero: { eyebrow: 'Legal', title: 'Privacy notice', description: 'How SINOTRUK TEAM handles information submitted through product, parts and RFQ enquiries.', image: '/images/reference/Service-Network.webp' },
    blocks: [
      { type: 'heading', text: 'Information submitted with an enquiry' },
      { type: 'paragraph', text: 'We use the contact details and procurement information you submit to respond to your enquiry and coordinate the requested commercial discussion.' },
      { type: 'heading', text: 'Data minimisation' },
      { type: 'paragraph', text: 'Do not send sensitive personal data that is not necessary for a truck or parts RFQ. You may ask us to correct or remove enquiry information by contacting us through the RFQ page.' },
      { type: 'heading', text: 'External links' },
      { type: 'paragraph', text: 'Links to third-party sites are governed by their own privacy practices.' },
    ],
    seo: { pageType: 'website', name: 'Privacy Notice', description: 'How SINOTRUK TEAM handles information submitted through product, parts and RFQ enquiries.' },
  },
  'about/who-we-are': {
    hero: { eyebrow: 'About / Who We Are', title: 'Who We Are', description: 'SINOTRUK company profile: heritage since 1930, HOWO, SITRAK and Huanghe brands, R&D and manufacturing capabilities, and global market reach.', image: '/images/reference/banner-about-1.webp' },
    blocks: [
      { type: 'heading', text: 'About SINOTRUK' },
      { type: 'paragraph', text: "China National Heavy Duty Truck Group Co., Ltd. (SINOTRUK) traces its roots to the Jinan Automobile Works founded in 1930 and stands as a pioneer of China's heavy-duty truck industry. In 1960 the Huanghe JN150 eight-ton truck completed development, opening the era of independently produced heavy trucks in China." },
      { type: 'paragraph', text: 'SINOTRUK focuses on the R&D, manufacturing and sale of commercial vehicles, covering heavy trucks, light commercial vehicles, special vehicles and key powertrain components. The Huanghe, SITRAK and HOWO brands form its commercial-vehicle product range, serving logistics, construction, urban operations and specialized transport applications worldwide.' },
      { type: 'paragraph', text: 'Key milestones include the 1983 introduction of Steyr heavy-truck technology from Austria, the launch of the HOWO series in 2004, the SITRAK series in 2013, and the new-generation Huanghe truck in 2020. Continuous product development has built capability across complete vehicles, engines, gearboxes, axles, materials and testing.' },
      { type: 'paragraph', text: 'Backed by a national enterprise technology center, a national heavy-truck engineering research center and a national heavy-truck quality inspection center, SINOTRUK exports to more than 110 countries and regions and keeps expanding its product, manufacturing and service capabilities for the global commercial-vehicle market.' },
      { type: 'image', src: '/images/reference/about-SINOTRUK.webp', alt: 'SINOTRUK commercial vehicle manufacturing base' },
    ],
    seo: { pageType: 'website', name: 'SINOTRUK Company Profile | HOWO, SITRAK & Huanghe Trucks', description: "SINOTRUK company profile: China's heavy-truck pioneer since 1930, maker of HOWO, SITRAK and Huanghe trucks, exporting commercial vehicles to 110+ countries." },
  },
  'about/our-journey': {
    hero: { eyebrow: 'About / Our Journey', title: 'Our Journey', description: 'A visual timeline of SINOTRUK development.', image: '/images/reference/banner-about-1.webp' },
    blocks: [
      { type: 'heading', text: 'The development journey of SINOTRUK' },
    ],
    seo: { pageType: 'website', name: 'SINOTRUK Development Journey | Huanghe, Steyr, HOWO & SITRAK', description: 'Follow the SINOTRUK development journey from early Jinan automobile manufacturing to the Huanghe JN150, Steyr technology, HOWO, SITRAK and the new-generation Huanghe truck.' },
  },
  'about/our-facilities': {
    hero: { eyebrow: 'About / Our Facilities', title: 'Our Facilities', description: 'A visual look at assembly, manufacturing, inspection and testing operations.', image: '/images/reference/banner-about-1.webp' },
    blocks: [
      { type: 'heading', text: 'Manufacturing and quality processes' },
      { type: 'paragraph', text: 'We have advanced capabilities in assembly, machining, welding, painting, inspection and vehicle testing.' },
    ],
    seo: { pageType: 'website', name: 'Our Facilities', description: 'A visual look at assembly, manufacturing, inspection and testing operations.' },
  },
  'service/after-sales-service': {
    hero: { eyebrow: 'Service / After-sales Service', title: 'After-sales Service', description: 'Maintenance guidance, technical training and parts-support information for commercial-truck operations.', image: '/images/reference/banner-ser.webp' },
    blocks: [
      { type: 'heading', text: 'Maintenance & Repair' },
      { type: 'paragraph', text: 'Scheduled maintenance helps reduce unplanned downtime, extend service intervals and keep each vehicle operating reliably. Driver-operation guides and repair instructions support faster, more consistent service decisions.' },
      { type: 'image', src: '/images/reference/After-sales-service-3.webp', alt: 'Truck maintenance support' },
      { type: 'heading', text: 'Technical Training' },
      { type: 'paragraph', text: 'Driver and repair training can help operators understand vehicle handling, fault diagnosis and maintenance procedures. Training can cover vehicle structure, operating principles and service-safe working practices.' },
      { type: 'list', items: ['Driver operation training', 'Driver safety training', 'Fuel-efficient driving training', 'Vehicle fault-diagnosis training'] },
      { type: 'image', src: '/images/reference/After-sales-service-4.webp', alt: 'Technical training for commercial truck service' },
      { type: 'heading', text: 'Parts & Accessories' },
      { type: 'paragraph', text: 'Use the correct parts information to maintain fitment and vehicle performance. Share a part number, vehicle model or VIN when compatibility needs confirmation.' },
      { type: 'image', src: '/images/reference/Parts-Accessories-1.webp', alt: 'Commercial truck parts and accessories' },
    ],
    seo: { pageType: 'website', name: 'After-sales Service', description: 'Maintenance guidance, technical training and parts-support information for commercial-truck operations.' },
  },
  'service/maintenance-manual': {
    hero: { eyebrow: 'Service / Maintenance Manual', title: 'Maintenance Manual', description: 'A practical starting point for maintenance planning, operating checks and parts-support enquiries.', image: '/images/reference/banner-ser.webp' },
    blocks: [
      { type: 'heading', text: 'Routine Checks' },
      { type: 'paragraph', text: 'Establish a consistent pre-operation and scheduled-maintenance routine for the truck’s operating environment. Confirm the relevant manual and configuration details before performing service work.' },
      { type: 'list', items: ['Fluids, tyres and visible-condition checks', 'Brake, steering and lighting checks', 'Scheduled lubrication and replacement items', 'Configuration-specific service requirements'] },
      { type: 'image', src: '/images/reference/After-sales-service-3.webp', alt: 'Routine commercial truck maintenance checks' },
      { type: 'heading', text: 'Repair Preparation' },
      { type: 'paragraph', text: 'Prepare the vehicle identification and fault information before seeking repair support. Clear model, VIN and symptom details help ensure the appropriate process and parts are considered.' },
      { type: 'image', src: '/images/reference/After-sales-service-4.webp', alt: 'Commercial truck repair preparation' },
      { type: 'heading', text: 'Parts Support' },
      { type: 'paragraph', text: 'For replacement parts, use the available part number or vehicle identification details to confirm compatibility before ordering.' },
      { type: 'image', src: '/images/reference/Parts-Accessories-1.webp', alt: 'Commercial truck replacement parts' },
    ],
    seo: { pageType: 'website', name: 'Maintenance Manual', description: 'A practical starting point for maintenance planning, operating checks and parts-support enquiries.' },
  },
  'service/service-broadcast': {
    hero: { eyebrow: 'Service / Service Broadcast', title: 'Service Broadcast', description: 'Service guidance and support topics that help fleets plan maintenance, repair and operating checks.', image: '/images/reference/banner-ser.webp' },
    blocks: [
      { type: 'heading', text: 'Planned Maintenance' },
      { type: 'paragraph', text: 'Regular inspection and maintenance are essential for dependable vehicle availability. Follow the applicable maintenance schedule and use the correct procedures for each vehicle configuration.' },
      { type: 'image', src: '/images/reference/After-sales-service-3.webp', alt: 'Planned truck maintenance service' },
      { type: 'heading', text: 'Diagnostics & Repair Support' },
      { type: 'paragraph', text: 'A structured service process helps technicians identify faults efficiently and organise repair work around the vehicle’s actual configuration and condition.' },
      { type: 'list', items: ['Engine and cooling system checks', 'Transmission and axle inspections', 'Brake and pneumatic system checks', 'Electrical and air-conditioning checks'] },
      { type: 'image', src: '/images/reference/After-sales-service-4.webp', alt: 'Truck diagnostics and repair support' },
      { type: 'heading', text: 'Parts Identification' },
      { type: 'paragraph', text: 'Accurate parts identification is the starting point for a reliable repair. Include the relevant vehicle details when submitting a parts or compatibility enquiry.' },
      { type: 'image', src: '/images/reference/Parts-Accessories-1.webp', alt: 'Truck spare parts identification' },
    ],
    seo: { pageType: 'website', name: 'Service Broadcast', description: 'Service guidance and support topics that help fleets plan maintenance, repair and operating checks.' },
  },
}

/** 导入页面管理后台的静态页 id（用于 sitemap 排除等） */
export const staticPageIds = Object.keys(staticPageDefaults)

/**
 * 读取静态页可编辑数据：PageContent（published）优先，未配置回退默认。
 * SEO 优先级：PageContent SEO 字段 > SeoMeta > 默认。
 */
export async function getStaticPageData(id: string): Promise<StaticPageData> {
  const defaults = staticPageDefaults[id]
  const page = await prisma.pageContent.findUnique({ where: { id } })
  const live = page && page.status === 'published'
  const dbBlocks = live ? parsePageContent(page.content) : []
  const dbHero = dbBlocks.find((block): block is Extract<ContentBlock, { type: 'hero' }> => block.type === 'hero')

  const hero: StaticPageHero = dbHero
    ? { eyebrow: dbHero.eyebrow, title: dbHero.title, description: dbHero.description, image: dbHero.image || defaults.hero.image }
    : defaults.hero

  const blocks = dbBlocks.length ? dbBlocks.filter((block) => block.type !== 'hero') : defaults.blocks

  const hasContentSeo = Boolean(page && (page.seoTitle || page.seoDescription || page.seoKeywords || page.canonical || page.ogTitle || page.ogDescription || page.ogImage || page.noindex))
  const seo: SeoInput = hasContentSeo && page
    ? {
        path: `/${id}`,
        pageType: defaults.seo.pageType,
        name: page.seoTitle || defaults.seo.name,
        description: page.seoDescription || defaults.seo.description,
        image: page.ogImage || undefined,
        noIndex: page.noindex || undefined,
        override: {
          ...(page.seoTitle ? { title: page.seoTitle } : {}),
          ...(page.seoDescription ? { description: page.seoDescription } : {}),
          ...(page.seoKeywords ? { keywords: page.seoKeywords } : {}),
          ...(page.canonical ? { canonical: page.canonical } : {}),
          ...(page.ogTitle ? { ogTitle: page.ogTitle } : {}),
          ...(page.ogDescription ? { ogDescription: page.ogDescription } : {}),
          ...(page.ogImage ? { ogImage: page.ogImage } : {}),
        },
      }
    : await staticPageSeoInput(`/${id}`, defaults.seo)

  return { hero, blocks, seo }
}
