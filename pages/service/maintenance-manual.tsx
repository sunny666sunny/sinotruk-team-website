import type { GetStaticProps } from 'next'
import ServicePageLayout from '@/components/service/ServicePageLayout'
import { getStaticPageData, staticPageDefaults, type StaticPageData } from '@/lib/content/static-page-data'
import { getPublicSettings, type PublicSettings } from '@/lib/site-settings'

export default function MaintenanceManualPage({ data, settings }: { data?: StaticPageData; settings?: PublicSettings }) {
  return <ServicePageLayout title="Maintenance Manual" description="A practical starting point for maintenance planning, operating checks and parts-support enquiries." path="/service/maintenance-manual" seo={data?.seo} hero={data?.hero ?? staticPageDefaults['service/maintenance-manual'].hero} blocks={data?.blocks} settings={settings} sections={[
    { title: 'Routine Checks', description: "Establish a consistent pre-operation and scheduled-maintenance routine for the truck's operating environment. Confirm the relevant manual and configuration details before performing service work.", image: '/images/reference/After-sales-service-3.webp', imageAlt: 'Routine commercial truck maintenance checks', bullets: ['Fluids, tyres and visible-condition checks', 'Brake, steering and lighting checks', 'Scheduled lubrication and replacement items', 'Configuration-specific service requirements'] },
    { title: 'Repair Preparation', description: 'Prepare the vehicle identification and fault information before seeking repair support. Clear model, VIN and symptom details help ensure the appropriate process and parts are considered.', image: '/images/reference/After-sales-service-4.webp', imageAlt: 'Commercial truck repair preparation' },
    { title: 'Parts Support', description: 'For replacement parts, use the available part number or vehicle identification details to confirm compatibility before ordering.', image: '/images/reference/Parts-Accessories-1.webp', imageAlt: 'Commercial truck replacement parts' },
  ]} />
}

export const getStaticProps: GetStaticProps<{ data: StaticPageData; settings: PublicSettings }> = async () => {
  const [data, settings] = await Promise.all([getStaticPageData('service/maintenance-manual'), getPublicSettings()])
  return { props: { data, settings }, revalidate: 300 }
}
