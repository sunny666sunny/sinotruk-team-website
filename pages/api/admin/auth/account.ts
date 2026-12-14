import type { NextApiRequest, NextApiResponse } from 'next'
import { getAdminSession } from '@/lib/security/api-auth'
import { generateToken, hashPassword, verifyPassword } from '@/lib/auth'
import { prisma } from '@/lib/db'

type AccountDependencies = {
  getAdminSession: typeof getAdminSession
  prisma: any
  verifyPassword: typeof verifyPassword
  hashPassword: typeof hashPassword
  generateToken: typeof generateToken
}

export function createAccountHandler(overrides: Partial<AccountDependencies> = {}) {
  const dependencies: AccountDependencies = { getAdminSession, prisma, verifyPassword, hashPassword, generateToken, ...overrides }

  return async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== 'PUT') return res.status(405).json({ error: 'Method not allowed' })
    const session = dependencies.getAdminSession(req)
    if (!session) return res.status(401).json({ error: 'Unauthorized' })

    const currentPassword = String(req.body?.currentPassword || '')
    const username = String(req.body?.username || '').trim() || session.username
    const newPassword = String(req.body?.newPassword || '')
    if (!currentPassword) return res.status(400).json({ error: '请输入当前密码' })
    if (!username) return res.status(400).json({ error: '请输入账号' })
    if (newPassword && newPassword.length < 8) return res.status(400).json({ error: '新密码至少需要 8 位' })

    try {
      const admin = await dependencies.prisma.admin.findUnique({ where: { id: session.id } })
      if (!admin || !dependencies.verifyPassword(currentPassword, admin.password)) return res.status(401).json({ error: '当前密码错误' })
      const duplicate = await dependencies.prisma.admin.findFirst({ where: { username, NOT: { id: admin.id } } })
      if (duplicate) return res.status(409).json({ error: '该账号已存在' })
      const updated = await dependencies.prisma.admin.update({
        where: { id: admin.id },
        data: { username, ...(newPassword ? { password: dependencies.hashPassword(newPassword) } : {}) },
      })
      return res.status(200).json({ token: dependencies.generateToken({ id: updated.id, username: updated.username }), user: { id: updated.id, username: updated.username } })
    } catch (error) {
      console.error('Admin account update failed:', error)
      return res.status(500).json({ error: '账号修改暂时不可用' })
    }
  }
}

export default createAccountHandler()
