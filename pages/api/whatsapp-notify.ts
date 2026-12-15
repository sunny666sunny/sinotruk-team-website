import type { NextApiRequest, NextApiResponse } from 'next'

const FEISHU_WEBHOOK_URL = 'https://open.feishu.cn/open-apis/bot/v2/hook/0a8ca31f-bcd9-4079-8085-514663ae7ddd'
const RATE_WINDOW_MS = 60_000
const hits = new Map<string, number>()

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ success: false })

  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown').split(',')[0].trim()
  const now = Date.now()
  for (const [key, ts] of hits) if (now - ts > RATE_WINDOW_MS) hits.delete(key)
  if ((hits.get(ip) ?? 0) > now - RATE_WINDOW_MS) return res.status(200).json({ success: true })
  hits.set(ip, now)

  const page = String(req.body?.page || '').slice(0, 200)
  const time = new Date().toISOString().replace('T', ' ').slice(0, 19)

  try {
    const feishuRes = await fetch(FEISHU_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        msg_type: 'interactive',
        card: {
          header: { title: { content: 'WhatsApp Click from sinotrukteam.com', tag: 'plain_text' }, template: 'green' },
          elements: [
            { tag: 'div', text: { tag: 'lark_md', content: `**Time:** ${time}\n**IP:** ${ip}\n**Page:** ${page || '/'}` } },
            { tag: 'div', text: { tag: 'lark_md', content: 'A visitor clicked the WhatsApp contact button.' } },
          ],
        },
      }),
    })
    const result = await feishuRes.json()
    return res.status(200).json({ success: feishuRes.ok && result.code === 0 })
  } catch {
    return res.status(200).json({ success: false })
  }
}
