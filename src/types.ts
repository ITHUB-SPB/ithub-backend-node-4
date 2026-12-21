import * as z from 'zod'
import type { metaSchema } from './schemas/common.schema.js'

export type ErrorWithCode = Error & { code?: `${4 | 5}${number}${number}` }

export type BaseEntity = { id: string | number }

export type DataWithMeta<T> = {
    data: Partial<T>[]
    meta: z.infer<typeof metaSchema>
}

export type AuthUser = {
    id: number
    email: string
    role: 'user' | 'moderator'
}

export type JwtPayload = {
    sub: number
    email: string
    role: 'user' | 'moderator'
    type: 'access' | 'refresh'
}