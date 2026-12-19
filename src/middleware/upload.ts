import type { RequestHandler } from 'express'
import multer from 'multer'
import { randomUUID } from 'node:crypto'
import { writeFile, unlink } from 'node:fs/promises'
import { ApiError } from './error-handling.js'

const maxSize = 2 * 1024 * 1024
const upload = multer({ limits: { fileSize: maxSize + 1, fieldSize: 10240, fields: 5 } }).single('image')

export const uploadProductImage: RequestHandler = (req, res, next) => {
  if (!req.is('multipart/form-data')) throw new ApiError(415, 'Ожидается multipart/form-data')
  upload(req, res, (error: unknown) => {
    if (error) return next(new ApiError(400, 'Нужен один файл в поле image до 2 МБ'))
    next()
  })
}

export async function withImage<T>(file: Express.Multer.File | undefined, save: (url?: string) => Promise<T>) {
  if (!file) return save()
  if (file.size > maxSize) throw new ApiError(413, 'Размер изображения больше 2 МБ')
  const png = file.mimetype === 'image/png' && file.buffer.toString('hex', 0, 8) === '89504e470d0a1a0a'
  const jpg = file.mimetype === 'image/jpeg' && file.buffer.toString('hex', 0, 3) === 'ffd8ff'
  if (!png && !jpg) throw new ApiError(400, 'Разрешены только JPEG и PNG')

  const name = randomUUID() + (png ? '.png' : '.jpg')
  const path = 'assets/uploads/' + name
  await writeFile(path, file.buffer)
  try {
    return await save('/static/' + name)
  } catch (error) {
    await unlink(path)
    throw error
  }
}
