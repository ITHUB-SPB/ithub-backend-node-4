import { Router, type Request, type Response, type NextFunction } from 'express'
import * as z from 'zod'

import { accountsRepository } from '../repository/accounts.repository.js'
import { formatSuccess } from '../middleware/format-result.js'
import { hashPassword, verifyPassword } from '../utils/password.js'
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt.js'
import { setRefreshCookie, clearRefreshCookie } from '../utils/token-cookie.js'
import { httpError } from '../utils/http-error.js'
import { registerInputSchema, loginInputSchema, refreshInputSchema, logoutInputSchema } from '../schemas/auth.schema.js'

export const authRouter = Router()

authRouter.post('/register', async (request: Request, response: Response, next: NextFunction) => {
    try {
        const input = z.parse(registerInputSchema, request)
        const existing = await accountsRepository.findByEmail(input.body.email)
        if (existing) throw httpError('Пользователь с таким email уже существует', '409')

        const hashed = await hashPassword(input.body.password)
        const account = await accountsRepository.add(input, hashed)

        formatSuccess(response, { account }, '201')
    } catch (error) {
        next(error)
    }
})

authRouter.post('/login', async (request: Request, response: Response, next: NextFunction) => {
    try {
        const input = z.parse(loginInputSchema, request)
        const account = await accountsRepository.findByEmail(input.body.email)
        if (!account) throw httpError('Неверный email или пароль', '401')

        const valid = await verifyPassword(input.body.password, account.password)
        if (!valid) throw httpError('Неверный email или пароль', '401')

        const user = { id: account.id, email: account.email, role: account.role }
        const accessToken = signAccessToken(user)
        const refreshToken = signRefreshToken(user)

        setRefreshCookie(response, refreshToken)
        formatSuccess(response, {
            account: { id: user.id, email: user.email, role: user.role },
            accessToken,
        }, '200')
    } catch (error) {
        next(error)
    }
})

authRouter.post('/refresh', (request: Request, response: Response, next: NextFunction) => {
    try {
        const input = z.parse(refreshInputSchema, request)
        const payload = verifyRefreshToken(input.cookies.refreshToken)
        const user = { id: payload.sub, email: payload.email, role: payload.role }

        const accessToken = signAccessToken(user)
        const refreshToken = signRefreshToken(user)

        setRefreshCookie(response, refreshToken)
        formatSuccess(response, { accessToken }, '200')
    } catch (error) {
        next(error)
    }
})

authRouter.post('/logout', (request: Request, response: Response, next: NextFunction) => {
    try {
        z.parse(logoutInputSchema, request)
        clearRefreshCookie(response)
        formatSuccess(response, { message: 'Выход выполнен' }, '200')
    } catch (error) {
        next(error)
    }
})