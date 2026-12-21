import * as z from 'zod'

export const nonNegativeNumber = z.number().int().refine(value => value >= 0)

export const metaSchema = z.strictObject({
    total: nonNegativeNumber,
    page: nonNegativeNumber,
    limit: nonNegativeNumber,
    pages: nonNegativeNumber,
})

export const paginationQuerySchema = z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(10),
})

export const authHeaderSchema = z.object({
    authorization: z.string().regex(/^Bearer\s+\S+$/, 'Ожидается заголовок Authorization: Bearer <token>'),
})

export const idParamSchema = z.object({
    id: z.coerce.number().int().positive(),
})