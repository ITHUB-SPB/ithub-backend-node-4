import { z } from 'zod'

export const positiveInt = z.coerce.number().int().positive().max(2147483647)
export const headers = z.object({ authorization: z.string().regex(/^Bearer \S+$/i) })
export const pagination = z.object({
  page: positiveInt.default(1),
  limit: positiveInt.default(10)
})
