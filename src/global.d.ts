declare global {
    namespace NodeJS {
        interface ProcessEnv {
            DEBUG?: string
            DATABASE_URL?: string
            JWT_ACCESS_SECRET?: string
            JWT_REFRESH_SECRET?: string
            ACCESS_TOKEN_TTL?: string
            REFRESH_TOKEN_TTL?: string
            PORT?: string
            UPLOAD_DIR?: string
        }
    }

    namespace Express {
        interface Request {
            user?: {
                id: number
                email: string
                role: 'user' | 'moderator'
            }
        }
    }
}

export {}