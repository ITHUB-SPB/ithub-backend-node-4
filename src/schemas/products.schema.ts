import { z } from 'zod'
import { Category } from '../../generated/prisma/enums.js'

import { positiveInt, headers, pagination } from './common.schema.js'

const category = z.enum(Category)
const price = z.string().trim().min(1).transform(Number).pipe(z.number().nonnegative())

export const getManyProductsInputSchema = z.object({
  query: pagination.extend({
    category: category.optional(),
    minPrice: price.default(0),
    maxPrice: price.default(Number.MAX_VALUE),
    creator: z.union([positiveInt, z.email()]).optional()
  }).refine(q => q.minPrice <= q.maxPrice, 'Минимальная цена выше максимальной')
})

export const productParams = z.object({ id: positiveInt })

const fields = z.strictObject({
  name: z.string().trim().min(2).max(100),
  price: price.refine(value => value > 0, 'Цена должна быть больше нуля'),
  category,
  description: z.string().max(500).optional()
})

export const createProductInputSchema = z.object({
  headers,
  body: fields
})

export const updateProductInputSchema = createProductInputSchema.extend({
  params: productParams,
  body: fields.partial(),
  file: z.unknown().optional()
}).refine(input => input.file || Object.keys(input.body).length, 'Нет данных для обновления')
