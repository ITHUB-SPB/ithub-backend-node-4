import jwt from 'jsonwebtoken'
import type { AuthUser, JwtPayload } from '../types.js'

function getSecret(name: 'JWT_ACCESS_SECRET' | 'JWT_REFRESH_SECRET'): string {
    const secret = process.env[name]
    if (!secret) throw new Error(`Не задана переменная окружения ${name}`)
    return secret
}

function getTtl(name: 'ACCESS_TOKEN_TTL' | 'REFRESH_TOKEN_TTL', fallback: string): string {
    return process.env[name] ?? fallback
}

export function signAccessToken(user: AuthUser): string {
    const payload: JwtPayload = { sub: user.id, email: user.email, role: user.role, type: 'access' }
    return jwt.sign(payload, getSecret('JWT_ACCESS_SECRET'), {
        expiresIn: getTtl('ACCESS_TOKEN_TTL', '15m'),
    } as jwt.SignOptions)
}

export function signRefreshToken(user: AuthUser): string {
    const payload: JwtPayload = { sub: user.id, email: user.email, role: user.role, type: 'refresh' }
    return jwt.sign(payload, getSecret('JWT_REFRESH_SECRET'), {
        expiresIn: getTtl('REFRESH_TOKEN_TTL', '7d'),
    } as jwt.SignOptions)
}

export function verifyAccessToken(token: string): JwtPayload {
    const payload = jwt.verify(token, getSecret('JWT_ACCESS_SECRET')) as unknown as JwtPayload
    if (payload.type !== 'access') throw new Error('Неверный тип токена')
    return payload
}

export function verifyRefreshToken(token: string): JwtPayload {
    const payload = jwt.verify(token, getSecret('JWT_REFRESH_SECRET')) as unknown as JwtPayload
    if (payload.type !== 'refresh') throw new Error('Неверный тип токена')
    return payload
}