import type { Request, Response, NextFunction } from 'express'
import { verifyAccessToken } from '../utils/jwt.js'
import { httpError } from '../utils/http-error.js'

function extractToken(request: Request): string | null {
    const header = request.headers.authorization
    if (!header?.startsWith('Bearer ')) return null
    return header.slice('Bearer '.length).trim()
}

export function requireAuth(request: Request, _response: Response, next: NextFunction): void {
    const token = extractToken(request)
    if (!token) {
        next(httpError('Требуется аутентификация', '401'))
        return
    }

    try {
        const payload = verifyAccessToken(token)
        request.user = { id: payload.sub, email: payload.email, role: payload.role }
        next()
    } catch {
        next(httpError('Недействительный токен', '401'))
    }
}

export function requireRole(...roles: Array<'user' | 'moderator'>) {
    return (request: Request, _response: Response, next: NextFunction): void => {
        if (!request.user) {
            next(httpError('Требуется аутентификация', '401'))
            return
        }
        if (!roles.includes(request.user.role)) {
            next(httpError('Недостаточно прав', '403'))
            return
        }
        next()
    }
}