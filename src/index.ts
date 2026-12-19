import 'dotenv/config'
import express from 'express'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import { mkdirSync } from 'node:fs'
import { z } from 'zod'
import { ru } from 'zod/locales'
import { productsRouter } from './routes/products.js'
import { users } from './routes/users.js'
import { auth } from './routes/auth.js'
import logger from './middleware/logging.js'
import errorHandler, { ApiError } from './middleware/error-handling.js'

z.config(ru())
if (!process.env.JWT_SECRET) throw Error('Не задан JWT_SECRET')
mkdirSync('assets/uploads', { recursive: true })
const app = express()

app.use(logger)
app.use(helmet({ frameguard: { action: 'deny' } }))
app.use(express.json({ limit: '10kb' }))
app.use(cookieParser())
app.use('/static', express.static('assets/uploads'))
app.use('/api/auth', auth)
app.use('/api/users', users)
app.use('/api/products', productsRouter)
app.use((_req, _res, next) => next(new ApiError(404, 'Ресурс не найден')))
app.use(errorHandler)

app.listen(Number(process.env['PORT'] ?? 3000))
