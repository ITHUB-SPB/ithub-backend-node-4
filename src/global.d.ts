import type { Role } from '../generated/prisma/enums.js'

declare global {
  namespace NodeJS {
    interface ProcessEnv {
      DATABASE_URL: string
      JWT_SECRET: string
      DEBUG?: 'true' | 'false'
    }
  }

  namespace Express {
    interface Request {
      user: { id: number, role: Role }
    }
  }
}
