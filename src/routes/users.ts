import { Router } from 'express'
import { accounts } from '../repository/accounts.repository.js'
import { guest, requireUser } from '../middleware/auth.js'
import { ApiError } from '../middleware/error-handling.js'
import { createProfileInputSchema } from '../schemas/accounts.schema.js'
import { pagination } from '../schemas/common.schema.js'
import { register } from './auth.js'

export const users: Router = Router()

users.post('/', guest, register)
users.use(requireUser)

users.get('/', async (req, res) => {
  if (req.user.role !== 'moderator') throw new ApiError(403, 'Нужны права модератора')
  const { page, limit } = pagination.parse(req.query)
  const { data, total } = await accounts.list((page - 1) * limit, limit)
  res.json({ success: true, data, meta: { total, page, limit, pages: Math.ceil(total / limit) } })
})

users.get('/me', async (req, res) => {
  res.json({ success: true, data: await accounts.me(req.user.id) })
})

users.post('/:id/profile', async (req, res) => {
  const { params, body } = createProfileInputSchema.parse(req)
  if (req.user.id !== params.id) throw new ApiError(403, 'Можно менять только свой профиль')
  const data = await accounts.profile(params.id, { bio: body.bio, avatar: body.avatar ?? null })
  res.json({ success: true, data })
})
