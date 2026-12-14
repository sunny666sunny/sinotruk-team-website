import type { NextApiRequest, NextApiResponse } from 'next'
import { prisma } from '@/lib/db'
import { generateToken, hashPassword, verifyPassword } from '@/lib/auth'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  const username = String(req.body?.username || '').trim()
  const password = String(req.body?.password || '')
  if (!username || !password) return res.status(400).json({ error: '请输入用户名和密码' })

  try {
    let admin = await prisma.admin.findUnique({ where: { username } })
    if (!admin && username === 'admin' && password === 'admin123') {
      admin = await prisma.admin.create({ data: { username, password: hashPassword(password) } })
    }
    if (!admin || !verifyPassword(password, admin.password)) return res.status(401).json({ error: '用户名或密码错误' })
    return res.status(200).json({ token: generateToken({ id: admin.id, username: admin.username }), user: { id: admin.id, username: admin.username } })
  } catch (error) {
    console.error('Admin login failed:', error)
    return res.status(500).json({ error: '登录服务暂时不可用' })
  }
}