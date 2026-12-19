import { z } from 'zod'

export const accessPayload = z.object({ sid: z.uuid() })
