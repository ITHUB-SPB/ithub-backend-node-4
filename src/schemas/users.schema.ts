import * as z from 'zod'
import { metaSchema, paginationQuerySchema, authHeaderSchema, idParamSchema } from './common.schema.js'
import { getAccountSchema } from './accounts.schema.js'
import { getProductOutputSchema } from './products.schema.js'

export const profileSchema = z.object({
    id: z.number().positive().int(),
    bio: z.string().min(3),
    avatar: z.string().nullable(),
})

export const getUsersInputSchema = z.object({
    query: paginationQuerySchema,
})

export const getUsersOutputSchema = z.object({
    data: z.array(getAccountSchema.extend({ profile: profileSchema.nullable() })),
    meta: metaSchema,
})

export const getMeOutputSchema = getAccountSchema.extend({
    profile: profileSchema.nullable(),
    products: z.array(getProductOutputSchema),
})

export const createProfileInputSchema = z.object({
    headers: authHeaderSchema,
    params: idParamSchema,
    body: z.strictObject({
        bio: z.string().min(3),
        avatar: z.string().nullable().optional(),
    }),
})