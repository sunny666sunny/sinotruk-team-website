const SERPER_ENDPOINT = 'https://google.serper.dev/search'

export interface SerperDeps {
  fetch?: typeof fetch
  headers?: Record<string, string>
}

export interface SearchHit {
  title: string
  link: string
  snippet: string
}

/**
 * 调用 Serper.dev 的 Google 搜索接口，返回有机结果的标题/摘要/链接组合文本，
 * 供 AI 作为真实检索素材补全缺失内容。Key 来自后台「AI 服务配置」。
 */
export async function serperSearch(query: string, options: { apiKey: string } & SerperDeps): Promise<SearchHit[]> {
  const apiKey = options.apiKey
  if (!apiKey) throw new Error('SERPER_API_KEY 未配置，请在系统设置 → AI 服务配置 中填写')
  const request = options.fetch || fetch
  const response = await request(SERPER_ENDPOINT, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': apiKey, ...options.headers },
    body: JSON.stringify({ q: query, gl: 'en', hl: 'en', num: 8 }),
  })
  if (!response.ok) {
    const detail = await response.text().catch(() => '')
    throw new Error(`Serper 检索失败 HTTP ${response.status}${detail ? `: ${detail}` : ''}`)
  }
  const payload = (await response.json()) as { organic?: { title?: string; link?: string; snippet?: string }[] }
  const results = (payload.organic || [])
    .map((item) => ({ title: item.title || '', link: item.link || '', snippet: (item.snippet || '').replace(/\s+/g, ' ').trim() }))
    .filter((hit) => hit.title || hit.snippet)
  if (!results.length) throw new Error('Serper 检索未返回任何结果')
  return results
}