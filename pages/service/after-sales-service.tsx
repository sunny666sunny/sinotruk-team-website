import type { GetStaticProps } from 'next'
import ServicePageLayout from '@/components/service/ServicePageLayout';
import { getStaticPageData, staticPageDefaults, type StaticPageData } from '@/lib/content/static-page-data';
import { getPublicSettings, type PublicSettings } from '@/lib/site-settings';

export default function AfterSalesServicePage({ data, settings }: { data?: StaticPageData; settings?: PublicSettings }) {
  return <ServicePageLayout title="After-sales Service" description="Maintenance guidance, technical training and parts-support information for commercial-truck operations." path="/service/after-sales-service" seo={data?.seo} hero={data?.hero ?? staticPageDefaults['service/after-sales-service'].hero} blocks={data?.blocks} settings={settings} sections={[
    { title: 'Maintenance & Repair', description: 'Scheduled maintenance helps reduce unplanned downtime, extend service intervals and keep each vehicle operating reliably. Driver-operation guides and repair instructions support faster, more consistent service decisions.', image: '/images/reference/After-sales-service-3.webp', imageAlt: 'Truck maintenance support' },
    { title: 'Technical Training', description: 'Driver and repair training can help operators understand vehicle handling, fault diagnosis and maintenance procedures. Training can cover vehicle structure, operating principles and service-safe working practices.', image: '/images/reference/After-sales-service-4.webp', imageAlt: 'Technical training for commercial truck service', bullets: ['Driver operation training', 'Driver safety training', 'Fuel-efficient driving training', 'Vehicle fault-diagnosis training'] },
    { title: 'Parts & Accessories', description: 'Use the correct parts information to maintain fitment and vehicle performance. Share a part number, vehicle model or VIN when compatibility needs confirmation.', image: '/images/reference/Parts-Accessories-1.webp', imageAlt: 'Commercial truck parts and accessories' },
  ]} />;
}

export const getStaticProps: GetStaticProps<{ data: StaticPageData; settings: PublicSettings }> = async () => {
  const [data, settings] = await Promise.all([getStaticPageData('service/after-sales-service'), getPublicSettings()])
  return { props: { data, settings }, revalidate: 300 }
}
