import 'dotenv/config'
import path from 'node:path'
import express from 'express'
import cookieParser from 'cookie-parser'
import helmet from 'helmet'
import { rateLimit } from 'express-rate-limit'
import * as z from 'zod'
import { ru } from 'zod/locales'

import { productsRouter } from './routes/products.js'
import { authRouter } from './routes/auth.js'
import { usersRouter } from './routes/users.js'
import { logger, errorHandler } from './middleware/index.js'
import type { ErrorWithCode } from './types.js'

z.config(ru())

const app = express()

app.use(helmet({ contentSecurityPolicy: false }))

const globalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: true,
    legacyHeaders: false,
})
app.use(globalLimiter)

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
})

app.use(express.json({ limit: '10kb' }))
app.use(express.urlencoded({ extended: true, limit: '10kb' }))
app.use(cookieParser())

app.use('/static', express.static(path.join(import.meta.dirname, '..', 'assets', 'uploads')))

app.use(logger)

app.use('/api/products', productsRouter)
app.use('/api/auth', authLimiter, authRouter)
app.use('/api/users', usersRouter)

app.use((_request: express.Request, _response: express.Response, next: express.NextFunction) => {
    const error = new Error('Ресурс не найден') as ErrorWithCode
    error.code = '404'
    next(error)
})

app.use(errorHandler)

const port = Number(process.env['PORT'] ?? 3000)
app.listen(port, () => {
    console.log(`Server started on http://localhost:${port}`)
})