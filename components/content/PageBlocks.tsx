import Link from 'next/link'
import { SiteImage } from '@/components/SiteImage'
import { type ContentBlock } from '@/lib/content/page-blocks'

function BlockView({ block }: { block: ContentBlock }) {
  switch (block.type) {
    case 'heading':
      return <h2 className="mb-5 mt-12 [font-family:var(--industrial-display)] text-3xl font-semibold uppercase leading-tight first:mt-0 sm:text-4xl">{block.text}</h2>
    case 'paragraph':
      return <p className="mb-6 leading-8 text-[var(--industrial-muted)]">{block.text}</p>
    case 'list':
      return <ul className="my-6 space-y-3 border-l-2 border-[var(--industrial-accent)] pl-6">{block.items.map((value, i) => <li key={i} className="leading-7 text-[var(--industrial-muted)] before:mr-3 before:text-[var(--industrial-accent)] before:content-['—']">{value}</li>)}</ul>
    case 'image':
      return <figure className="my-8"><div className="relative aspect-[16/9] overflow-hidden border border-[var(--industrial-line)]"><SiteImage src={block.src} alt={block.alt} fill sizes="100vw" className="object-cover" /></div>{block.caption && <figcaption className="mt-3 text-sm text-[var(--industrial-muted)]">{block.caption}</figcaption>}</figure>
    case 'imageGrid':
      return <div className="my-8 grid gap-4 md:grid-cols-2">{block.images.filter(img => img.src).map((img, i) => <figure key={i} className="relative aspect-[4/3] overflow-hidden border border-[var(--industrial-line)]"><SiteImage src={img.src} alt={img.alt} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" /></figure>)}</div>
    case 'cta':
      return <section className="my-14 bg-[var(--color-ink)] py-16 text-white"><div className="mx-auto max-w-4xl px-4 text-center sm:px-6"><p className="text-xs font-bold uppercase tracking-[.12em] text-slate-300">RFQ ready</p><h2 className="mt-3 text-3xl font-extrabold">{block.title}</h2><p className="mt-4 text-slate-300">{block.text}</p><Link href={block.buttonHref || '/contact'} className="mt-7 inline-flex rounded-sm bg-[var(--color-signal)] px-5 py-3 text-sm font-bold hover:bg-[var(--color-signal-dark)]">{block.buttonText || 'Request a Quote'}</Link></div></section>
    default:
      return null
  }
}

/** 渲染非 hero 内容区块（hero 由各页面自行渲染为 PageHero） */
export default function PageBlocks({ blocks }: { blocks: ContentBlock[] }) {
  return <>{blocks.map((block, index) => <BlockView key={index} block={block} />)}</>
}
