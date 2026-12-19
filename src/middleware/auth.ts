import type { Request, RequestHandler } from 'express'
import { createHash, randomUUID } from 'node:crypto'
import jwt from 'jsonwebtoken'
import { prisma } from '../prisma.js'
import { accessPayload } from '../schemas/auth.schema.js'
import { ApiError } from './error-handling.js'

export function tokenHash(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

export function accessToken(sid: string) {
  return jwt.sign({ sid }, process.env.JWT_SECRET, { expiresIn: '15m', jwtid: randomUUID() })
}

function sessionId(req: Request) {
  const header = req.get('Authorization')
  if (!header || !/^Bearer \S+$/i.test(header)) return
  try {
    const token = jwt.verify(header.slice(7), process.env.JWT_SECRET, { algorithms: ['HS256'] })
    return accessPayload.parse(token).sid
  } catch {
    return
  }
}

export function refreshSession(req: Request) {
  const token: string | undefined = req.cookies['refreshToken']
  if (!token) return null
  return prisma.session.findUnique({
    where: { tokenHash: tokenHash(token), expiresAt: { gt: new Date() } }
  })
}

export const requireUser: RequestHandler = async (req, _res, next) => {
  const id = sessionId(req)
  if (!id) throw new ApiError(401, 'Нужен действующий access-токен')
  const session = await prisma.session.findUnique({
    where: { id, expiresAt: { gt: new Date() } },
    select: { account: { select: { id: true, role: true } } }
  })
  if (!session) throw new ApiError(401, 'Сессия завершена')
  req.user = session.account
  next()
}

export const guest: RequestHandler = async (req, _res, next) => {
  const id = sessionId(req)
  if (await refreshSession(req) || (id && await prisma.session.findUnique({ where: { id } }))) {
    throw new ApiError(403, 'Сначала выйдите из аккаунта')
  }
  next()
}
