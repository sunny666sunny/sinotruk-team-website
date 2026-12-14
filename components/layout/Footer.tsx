import type { PublicSettings } from '@/lib/site-settings'
import { IndustrialFooter } from '@/components/industrial/IndustrialFooter'

export default function Footer({ settings }: { settings?: PublicSettings }) {
  return <IndustrialFooter settings={settings} />
}
