import type { NextApiRequest, NextApiResponse } from 'next'
import formidable from 'formidable'
import { readFile } from 'node:fs/promises'
import type { GeneratedArticle } from '@/lib/content-automation/generate'
import { fetchSourceDocument } from '@/lib/content-automation/feed'
import { extractFactPacket } from '@/lib/content-automation/extract'
import { completeJson } from '@/lib/ai/glm'
import { serperSearch, type SearchHit } from '@/lib/ai/serper'
import { getSettingValue } from '@/lib/settings'
import { defaultSaveDraft, toGeneratedArticle } from '@/lib/content-automation/generate-draft'
import { fingerprintUrl } from '@/lib/content-automation/fingerprint'
import { buildCrossPrompt, crossValidate, factsFromText, type CrossEntry, type ValidatedSet } from '@/lib/content-automation/crossverify'
import { getAdminSession } from '@/lib/security/api-auth'
import { prisma } from '@/lib/db'

export const config = { api: { bodyParser: false } }

const TEXT_EXT = /\.(txt|md|markdown|csv)$/i

type Dependencies = {
  getAdminSession: typeof getAdminSession
  prisma: any
  completeJson: typeof completeJson
  parseForm: (req: NextApiRequest) => Promise<[Record<string, unknown>, Record<string, formidable.File[] | undefined>]>
  fetchLink: (url: string, label: string) => Promise<CrossEntry | null>
  readTextFile: (path: string, name: string) => Promise<CrossEntry | null>
  getApiKey: () => Promise<string | null>
  search: (query: string, apiKey: string) => Promise<SearchHit[]>
  saveDraft: typeof defaultSaveDraft
  buildValidated: (entries: CrossEntry[], topic: string) => ValidatedSet
  buildPrompt: typeof buildCrossPrompt
  toArticle: typeof toGeneratedArticle
}

const parseForm: Dependencies['parseForm'] = (req) => new Promise((resolve, reject) => {
  formidable({ maxFiles: 8, maxFileSize: 2 * 1024 * 1024, allowEmptyFiles: false, multiples: true }).parse(req, (err, fields, files) => {
    if (err) reject(err); else resolve([fields as Record<string, unknown>, files as Record<string, formidable.File[] | undefined>])
  })
})

// formidable 在 multiples:true 时会把字段封装为 string[]，统一归一化为首元素字符串
const pick = <T>(value: unknown, defaultValue: T): T => {
  if (typeof value === 'string') return value as T
  if (Array.isArray(value) && typeof value[0] === 'string') return value[0] as T
  return defaultValue
}

async function loadLinks(links: string[], fetchLink: Dependencies['fetchLink']): Promise<CrossEntry[]> {
  const entries: CrossEntry[] = []
  for (const raw of links) {
    const url = raw.trim()
    if (!url || !/^https?:\/\//i.test(url)) continue
    const entry = await fetchLink(url, url)
    if (entry) entries.push(entry)
  }
  return entries
}

async function loadFiles(files: Record<string, formidable.File[] | undefined>, readTextFile: Dependencies['readTextFile']): Promise<CrossEntry[]> {
  const entries: CrossEntry[] = []
  for (const value of Object.values(files || {})) {
    if (!value) continue
    for (const file of value) {
      if (!file.originalFilename || !TEXT_EXT.test(file.originalFilename)) continue
      const entry = await readTextFile(file.filepath, file.originalFilename)
      if (entry) entries.push(entry)
    }
  }
  return entries
}

export function createCrossVerifyHandler(overrides: Partial<Dependencies> = {}) {
  const dependencies: Dependencies = {
    getAdminSession, prisma, completeJson, parseForm,
    fetchLink: async (url) => {
      try {
        const host = new URL(url).hostname
        const doc = await fetchSourceDocument(url, { allowedHosts: [host], maxBytes: 2_000_000, timeoutMs: 15_000, maxRedirects: 3 })
        const packet = extractFactPacket(doc.body, { title: url, url })
        return { label: `${host} · ${url}`, url, facts: packet.facts }
      } catch { return null }
    },
    readTextFile: async (path, name) => {
      try {
        const text = await readFile(path, 'utf8')
        return factsFromText(name, text)
      } catch { return null }
    },
    saveDraft: defaultSaveDraft,
    buildValidated: crossValidate,
    buildPrompt: buildCrossPrompt,
    toArticle: toGeneratedArticle,
    getApiKey: async () => process.env.SERPER_API_KEY || (await getSettingValue('serper_api_key')),
    search: (query, apiKey) => serperSearch(query, { apiKey }),
    ...overrides,
  }

  return async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
    if (!dependencies.getAdminSession(req)) return res.status(401).json({ error: 'Unauthorized' })

    try {
      const [fields, files] = await dependencies.parseForm(req)
      const topic = pick(fields.topic, '').trim()
      const links = pick(fields.links, '').split('\n').map((s) => s.trim()).filter(Boolean)
      const useSearch = String(pick(fields.useSearch, '')) === '1' || String(pick(fields.useSearch, '')) === 'true'
      if (!topic && links.length === 0 && !files && !useSearch) return res.status(400).json({ error: '请填写主题，或提供来源链接/上传文件' })

      const fromLinks = await loadLinks(links, dependencies.fetchLink)
      const fromFiles = await loadFiles(files || {}, dependencies.readTextFile)
      const entries = [...fromLinks, ...fromFiles]

      let searchUsed = false
      let searchHits = 0
      if (useSearch && topic) {
        const apiKey = await dependencies.getApiKey()
        if (!apiKey) throw new Error('SERPER_API_KEY 未配置，请在 系统设置 → AI 服务配置 中填写后重试')
        const hits = await dependencies.search(topic, apiKey)
        searchHits = hits.length
        if (hits.length) {
          searchUsed = true
          entries.push({ label: `Web 检索 · ${topic}`, url: hits[0].link, facts: hits.map((h) => `${h.title}${h.snippet ? ` — ${h.snippet}` : ''}`) })
        }
      }

      const resolvedTopic = topic || (entries[0]?.label || '产业采购专题')
      if (entries.length === 0) return res.status(400).json({ error: '未能从提供的链接、文件或检索结果提取到内容' })

      const validated = dependencies.buildValidated(entries, resolvedTopic)
      const prompt = dependencies.buildPrompt(validated, resolvedTopic)
      const parsed = await dependencies.completeJson(prompt) as Partial<GeneratedArticle>
      const firstUrl = links[0] || (entries[0]?.url || '')
      const sourceUrl = /^https?:\/\//i.test(firstUrl.trim()) ? firstUrl.trim() : ''
      const article = dependencies.toArticle(parsed, { sourceUrl, sourceTitle: resolvedTopic, facts: [], quotedEntities: [], productHints: [] })

      const job = await dependencies.prisma.contentJob.create({ data: { sourceUrl: sourceUrl || `topic:${fingerprintUrl(resolvedTopic)}`, fingerprint: fingerprintUrl(sourceUrl || resolvedTopic), sourceTitle: resolvedTopic, status: 'queued' } })
      const saved = await dependencies.saveDraft(article, job.id)
      return res.status(201).json({ result: { status: 'draft', jobId: job.id, newsId: saved.newsId, corroborated: validated.corroborated.length, single: validated.single.length, searchUsed, searchHits } })
    } catch (error) {
      const message = error instanceof Error ? error.message : '生成失败'
      return res.status(400).json({ error: message })
    }
  }
}

export default createCrossVerifyHandler()