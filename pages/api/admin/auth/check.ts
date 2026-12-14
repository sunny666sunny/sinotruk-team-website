import type { NextApiRequest, NextApiResponse } from 'next'
import { verifyToken } from '@/lib/auth'

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const token = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.slice(7)
    : typeof req.cookies.admin_token === 'string'
      ? req.cookies.admin_token
      : ''
  const user = token ? verifyToken(token) : null
  if (!user) return res.status(401).json({ error: 'Unauthorized' })
  return res.status(200).json({ user })
}