export const blockTypes = ['hero', 'heading', 'paragraph', 'list', 'image', 'imageGrid', 'cta'] as const
export type BlockType = (typeof blockTypes)[number]

export type ContentBlock =
  | { type: 'hero'; eyebrow: string; title: string; description: string; image?: string }
  | { type: 'heading'; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'list'; items: string[] }
  | { type: 'image'; src: string; alt: string; caption?: string }
  | { type: 'imageGrid'; images: { src: string; alt: string }[] }
  | { type: 'cta'; title: string; text: string; buttonText: string; buttonHref: string }

export type PageContentData = { blocks: ContentBlock[] }

export const blockTypeLabels: Record<BlockType, string> = {
  hero: '首屏横幅',
  heading: '标题',
  paragraph: '段落',
  list: '列表',
  image: '单图',
  imageGrid: '双图',
  cta: '行动号召',
}

export function emptyBlock(type: BlockType): ContentBlock {
  switch (type) {
    case 'hero': return { type, eyebrow: '', title: '', description: '', image: '' }
    case 'heading': return { type, text: '' }
    case 'paragraph': return { type, text: '' }
    case 'list': return { type, items: [] }
    case 'image': return { type, src: '', alt: '' }
    case 'imageGrid': return { type, images: [{ src: '', alt: '' }, { src: '', alt: '' }] }
    case 'cta': return { type, title: '', text: '', buttonText: 'Request a Quote', buttonHref: '/contact' }
  }
}

function isBlock(value: unknown): value is ContentBlock {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Record<string, unknown>
  return typeof candidate.type === 'string' && (blockTypes as readonly string[]).includes(candidate.type)
}

export function parsePageContent(raw: string): ContentBlock[] {
  try {
    const data = JSON.parse(raw) as { blocks?: unknown }
    if (Array.isArray(data.blocks)) return data.blocks.filter(isBlock)
  } catch {
    // 旧数据或非法 JSON 时按空区块处理
  }
  return []
}

export function serializePageContent(blocks: ContentBlock[]): string {
  return JSON.stringify({ blocks })
}
