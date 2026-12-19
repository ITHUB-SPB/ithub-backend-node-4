import { z } from 'zod'
import { headers, positiveInt } from './common.schema.js'

export const createAccountInputSchema = z.object({
  body: z.strictObject({
    email: z.string().trim().toLowerCase().pipe(z.email()),
    password: z.string().min(8)
  })
})

export const createProfileInputSchema = z.object({
  headers,
  params: z.object({ id: positiveInt }),
  body: z.strictObject({
    bio: z.string().trim().min(3),
    avatar: z.string().trim().min(1).optional()
  })
})
