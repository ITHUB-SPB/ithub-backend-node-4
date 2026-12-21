import * as z from 'zod'
import { metaSchema, paginationQuerySchema, authHeaderSchema, idParamSchema } from './common.schema.js'

export const categorySchema = z.enum(['electronics', 'clothing', 'food', 'other'])

export const productSchema = z.object({
    id: z.number().positive().int(),
    accountId: z.number().positive().int(),
    name: z.string().min(2).max(100),
    price: z.number().positive(),
    category: categorySchema,
    description: z.string().max(500).nullable(),
    imageUrl: z.string().nullable(),
    archived: z.boolean(),
    createdAt: z.date(),
})

export const getProductOutputSchema = productSchema.extend({
    email: z.email(),
})

export const getProductDetailOutputSchema = getProductOutputSchema.extend({
    bio: z.string().nullable(),
    avatar: z.string().nullable(),
})

export const getManyProductsInputSchema = z.object({
    query: paginationQuerySchema.extend({
        category: categorySchema.optional(),
        creator: z.email().optional(),
        minPrice: z.coerce.number().nonnegative().optional(),
        maxPrice: z.coerce.number().nonnegative().optional(),
    }),
})

export const getProductsOutputSchema = z.array(getProductOutputSchema)

export const getProductsWithMetaOutputSchema = z.object({
    data: getProductsOutputSchema,
    meta: metaSchema,
})

const productMultipartBodySchema = z.object({
    name: z.string().min(2).max(100),
    price: z.coerce.number().positive(),
    category: categorySchema,
    description: z.string().max(500).optional(),
})

export const createProductInputSchema = z.object({
    headers: authHeaderSchema,
    body: productMultipartBodySchema,
})

export const updateProductInputSchema = z.object({
    headers: authHeaderSchema,
    params: idParamSchema,
    body: productMultipartBodySchema.partial(),
})