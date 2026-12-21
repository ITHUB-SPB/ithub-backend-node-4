import * as z from 'zod'

export const roleSchema = z.enum(['user', 'moderator'])

export const accountSchema = z.object({
    id: z.number().positive().int(),
    email: z.email().min(3),
    password: z.string().min(8),
    role: roleSchema,
    createdAt: z.date(),
})

export const getAccountSchema = accountSchema.omit({ password: true })

export const createAccountInputSchema = z.object({
    body: z.strictObject({
        email: z.email().min(3),
        password: z.string().min(8),
        role: roleSchema.optional().default('user'),
    }),
})