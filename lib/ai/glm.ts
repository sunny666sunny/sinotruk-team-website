const DEFAULT_MODEL = 'glm-4.5-flash'
const GLM_ENDPOINT = 'https://open.bigmodel.cn/api/paas/v4/chat/completions'

export interface CompleteJsonDeps {
  fetch?: typeof fetch
  env?: NodeJS.ProcessEnv
}

export async function completeJson(prompt: string, deps: CompleteJsonDeps = {}): Promise<unknown> {
  const env = deps.env || process.env
  const apiKey = env.GLM_API_KEY
  if (!apiKey) throw new Error('GLM_API_KEY 未配置')
  const request = deps.fetch || fetch
  const response = await request(GLM_ENDPOINT, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: env.GLM_MODEL || DEFAULT_MODEL,
      messages: [
        { role: 'system', content: 'You are a strict JSON producer. Respond only with valid JSON matching the requested contract.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.3,
      response_format: { type: 'json_object' },
    }),
  })
  if (!response.ok) {
    const detail = await response.text().catch(() => '')
    throw new Error(`GLM 请求失败 HTTP ${response.status}${detail ? `: ${detail}` : ''}`)
  }
  const payload = (await response.json()) as { choices?: { message?: { content?: string } }[] }
  const content = payload.choices?.[0]?.message?.content
  if (!content) throw new Error('GLM 返回为空')
  return JSON.parse(content)
}