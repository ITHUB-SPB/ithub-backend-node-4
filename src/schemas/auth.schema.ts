import * as z from 'zod'
import { accountSchema } from './accounts.schema.js'

export const getAuthSchema = accountSchema

export const registerInputSchema = z.object({
    body: z.strictObject({
        email: z.email().min(3),
        password: z.string().min(8),
    }),
})

export const loginInputSchema = z.object({
    body: z.strictObject({
        email: z.email().min(3),
        password: z.string().min(1),
    }),
})

export const refreshInputSchema = z.object({
    cookies: z.object({
        refreshToken: z.string().min(1),
    }),
})

export const logoutInputSchema = z.object({
    cookies: z.object({
        refreshToken: z.string().optional(),
    }),
})