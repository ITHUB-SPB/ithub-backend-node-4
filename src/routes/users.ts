import { Router, type Request, type Response, type NextFunction } from 'express'
import * as z from 'zod'

import { accountsRepository } from '../repository/accounts.repository.js'
import { formatSuccess } from '../middleware/format-result.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { httpError } from '../utils/http-error.js'
import { getUsersInputSchema, createProfileInputSchema } from '../schemas/users.schema.js'

export const usersRouter = Router()

usersRouter.get('/', requireAuth, requireRole('moderator'), async (request: Request, response: Response, next: NextFunction) => {
    try {
        const input = z.parse(getUsersInputSchema, request)
        const result = await accountsRepository.getAll(input)
        formatSuccess(response, result.data, '200', result.meta)
    } catch (error) {
        next(error)
    }
})

usersRouter.get('/me', requireAuth, async (request: Request, response: Response, next: NextFunction) => {
    try {
        const me = await accountsRepository.getMe(request.user!.id)
        formatSuccess(response, me, '200')
    } catch (error) {
        next(error)
    }
})

usersRouter.post('/:id/profile', requireAuth, async (request: Request, response: Response, next: NextFunction) => {
    try {
        const input = z.parse(createProfileInputSchema, {
            headers: request.headers,
            params: request.params,
            body: request.body,
        })

        if (request.user!.role !== 'moderator' && request.user!.id !== input.params.id) {
            throw httpError('Нет прав на изменение этого профиля', '403')
        }

        const me = await accountsRepository.upsertProfile(input.params.id, input.body)
        formatSuccess(response, me, '200')
    } catch (error) {
        next(error)
    }
})