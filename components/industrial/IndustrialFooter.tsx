import Link from 'next/link'
import Image from 'next/image'
import { ArrowUpRight, AtSign, Globe, Hash, MessageCircle } from 'lucide-react'
import { partCategories, productCategories, siteConfig } from '@/data/siteConfig'
import type { PublicSettings } from '@/lib/site-settings'

type FooterLink = { name: string; href: string }

const aboutLinks: FooterLink[] = [
  { name: 'Who We Are', href: '/about/who-we-are' },
  { name: 'Our Journey', href: '/about/our-journey' },
  { name: 'Our Facilities', href: '/about/our-facilities' },
]

const serviceLinks: FooterLink[] = [
  { name: 'After-sales Service', href: '/service/after-sales-service' },
  { name: 'Service Broadcast', href: '/service/service-broadcast' },
  { name: 'Maintenance Manual', href: '/service/maintenance-manual' },
]

const SOCIAL_ICONS = [
  { key: 'facebook', label: 'Facebook', Icon: Globe },
  { key: 'twitter', label: 'Twitter', Icon: Hash },
  { key: 'linkedin', label: 'LinkedIn', Icon: Globe },
  { key: 'youtube', label: 'YouTube', Icon: AtSign },
  { key: 'whatsapp', label: 'WhatsApp', Icon: MessageCircle },
  { key: 'wechat', label: 'WeChat', Icon: AtSign },
] as const

type SocialKey = (typeof SOCIAL_ICONS)[number]['key']

export function IndustrialFooter({ settings }: { settings?: PublicSettings }) {
  const contact = settings?.contact
  const phone = contact?.phone || siteConfig.contactInfo.phone
  const email = contact?.email || siteConfig.contactInfo.email
  const address = contact?.address || siteConfig.contactInfo.address
  const social = settings?.social
  const links = social ? SOCIAL_ICONS.filter(({ key }) => social[key as SocialKey]).map(({ key, label, Icon }) => ({ href: social[key as SocialKey], label, Icon })) : []

  return (
    <footer className="border-t border-[var(--industrial-line)] bg-[var(--industrial-bg)] text-[var(--industrial-text)]">
      <div className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid gap-12 border-b border-[var(--industrial-line)] pb-14 lg:grid-cols-[1.25fr_2.75fr] lg:gap-16 lg:pb-20">
          <div>
            <Image src="/images/logo-cnhtc.webp" alt="SINOTRUK TEAM" width={800} height={795} className="h-12 w-auto brightness-0 invert" />
            <address className="mt-7 max-w-sm not-italic text-sm leading-7 text-[var(--industrial-muted)]">
              {address}
              <br />
              <a href={`tel:${phone.replace(/[^+\d]/g, '')}`} className="hover:text-[var(--industrial-accent)]">{phone}</a>
              <br />
              <a href={`mailto:${email}`} className="hover:text-[var(--industrial-accent)]">{email}</a>
            </address>
            <Link href="/contact" className="mt-8 inline-flex min-h-11 items-center gap-3 bg-[var(--industrial-accent)] px-5 text-xs font-bold uppercase tracking-[0.08em] text-[#081113] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--industrial-text)]">
              Request Quote
              <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-x-6 gap-y-10 md:grid-cols-4">
            <FooterColumn title="ABOUT US" links={aboutLinks} />
            <FooterColumn title="PRODUCTS" links={productCategories.map((category) => ({ name: category.name, href: `/products/${category.id}` }))} />
            <FooterColumn title="PARTS" links={partCategories.map((category) => ({ name: category.name, href: `/parts?tab=${category.id}` }))} />
            <div>
              <FooterColumn title="SERVICE" links={serviceLinks} />
              <ul className="mt-5 space-y-3 text-sm text-[var(--industrial-muted)]">
                <li><Link href="/news" className="flex min-h-11 items-center hover:text-[var(--industrial-accent)]">News</Link></li>
                <li><Link href="/video" className="flex min-h-11 items-center hover:text-[var(--industrial-accent)]">Video</Link></li>
                <li><Link href="/contact" className="flex min-h-11 items-center hover:text-[var(--industrial-accent)]">Contact Us</Link></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-5 pt-6 text-xs text-[var(--industrial-muted)] md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} {settings?.siteName || 'SINOTRUK TEAM'}. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            {links.length > 0 && (
              <span className="flex items-center gap-4">
                {links.map(({ href, label, Icon }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={label}
                    onClick={label === 'WhatsApp' ? () => {
                      fetch('/api/whatsapp-notify', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ page: window.location.pathname }) }).catch(() => {})
                    } : undefined}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--industrial-line)] hover:border-[var(--industrial-accent)] hover:text-[var(--industrial-accent)]"
                  ><Icon aria-hidden="true" className="h-4 w-4" /></a>
                ))}
              </span>
            )}
            <Link href="/privacy" className="hover:text-[var(--industrial-accent)]">Privacy</Link>
            <Link href="/terms" className="hover:text-[var(--industrial-accent)]">Terms</Link>
            <Link href="/sitemap.xml" className="hover:text-[var(--industrial-accent)]">Sitemap</Link>
          </div>
        </div>
      </div>
    </footer>
  )
}

function FooterColumn({ title, links }: { title: string; links: FooterLink[] }) {
  return (
    <div>
      <h2 className="[font-family:var(--industrial-display)] text-base font-semibold uppercase tracking-[0.1em] text-[var(--industrial-text)]">{title}</h2>
      <ul className="mt-5 space-y-3 text-sm text-[var(--industrial-muted)]">
        {links.map((link) => <li key={link.name}><Link href={link.href} className="flex min-h-11 items-center hover:text-[var(--industrial-accent)]">{link.name}</Link></li>)}
      </ul>
    </div>
  )
}
