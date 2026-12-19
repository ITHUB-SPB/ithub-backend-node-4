import { Router, type RequestHandler } from 'express'
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { accounts } from '../repository/accounts.repository.js'
import { prisma } from '../prisma.js'
import { createAccountInputSchema } from '../schemas/accounts.schema.js'
import { accessToken, guest, refreshSession, tokenHash } from '../middleware/auth.js'
import { ApiError } from '../middleware/error-handling.js'

const derive = promisify(scrypt)
const week = 7 * 24 * 60 * 60 * 1000
const cookie = { httpOnly: true, sameSite: 'strict', secure: process.env['NODE_ENV'] === 'production', path: '/api' } as const
export const auth: Router = Router()

export const register: RequestHandler = async (req, res) => {
  const { email, password } = createAccountInputSchema.parse(req).body
  const salt = randomBytes(16).toString('hex')
  const key = await derive(password, salt, 64) as Buffer
  const data = await accounts.add({ email, password: salt + ':' + key.toString('hex') })
  res.status(201).json({ success: true, data })
}

auth.post('/register', guest, register)

auth.post('/login', guest, async (req, res) => {
  const { email, password } = createAccountInputSchema.parse(req).body
  const user = await accounts.find(email)
  const [salt = '', hash = ''] = user?.password.split(':') ?? []
  const key = await derive(password, salt, 64) as Buffer
  if (!user || hash.length !== 128 || !timingSafeEqual(key, Buffer.from(hash, 'hex'))) {
    throw new ApiError(401, 'Неверная почта или пароль')
  }

  const token = randomBytes(32).toString('hex')
  const session = await prisma.session.create({
    data: { accountId: user.id, tokenHash: tokenHash(token), expiresAt: new Date(Date.now() + week) }
  })
  res.cookie('refreshToken', token, { ...cookie, maxAge: week })
  res.json({ success: true, accessToken: accessToken(session.id) })
})

auth.post('/refresh', async (req, res) => {
  const session = await refreshSession(req)
  if (!session) throw new ApiError(401, 'Недействительный refresh-токен')
  res.json({ success: true, accessToken: accessToken(session.id) })
})

auth.post('/logout', async (req, res) => {
  const session = await refreshSession(req)
  res.clearCookie('refreshToken', cookie)
  if (!session) throw new ApiError(401, 'Нет активной сессии')
  await prisma.session.deleteMany({ where: { id: session.id } })
  res.json({ success: true })
})
