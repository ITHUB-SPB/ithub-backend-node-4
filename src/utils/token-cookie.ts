import type { Response } from 'express'

const REFRESH_COOKIE = 'refreshToken'

export function setRefreshCookie(response: Response, token: string): void {
    response.cookie(REFRESH_COOKIE, token, {
        httpOnly: true,
        sameSite: 'strict',
        secure: process.env['NODE_ENV'] === 'production',
        path: '/api/auth',
        maxAge: 7 * 24 * 60 * 60 * 1000,
    })
}

export function clearRefreshCookie(response: Response): void {
    response.clearCookie(REFRESH_COOKIE, { path: '/api/auth' })
}