import type { ErrorRequestHandler } from 'express'
import { ZodError, treeifyError } from 'zod'
import { Prisma } from '../../generated/prisma/client.js'

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

const errorHandler: ErrorRequestHandler = (err: unknown, _req, res, next) => {
  if (res.headersSent) return next(err)
  if (err instanceof ZodError) {
    res.status(422).json({ success: false, error: treeifyError(err) })
    return
  }
  let error = new ApiError(500, 'Ошибка сервера')
  if (err instanceof ApiError) error = err
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') error = new ApiError(409, 'Эта почта уже занята')
    if (err.code === 'P2025') error = new ApiError(404, 'Запись не найдена')
  }
  if (err instanceof Error && 'status' in err) {
    if (err.status === 413) error = new ApiError(413, 'Превышен размер запроса')
    if (err instanceof SyntaxError) error = new ApiError(400, 'Ошибка в JSON')
  }
  if (error.status === 500 && process.env.DEBUG === 'true') console.error(err)
  res.status(error.status).json({ success: false, error: error.message })
}

export default errorHandler
