import path from 'node:path'
import fs from 'node:fs'
import multer from 'multer'
import { httpError } from '../utils/http-error.js'

const uploadDir = path.resolve(process.cwd(), process.env['UPLOAD_DIR'] ?? 'assets/uploads')
fs.mkdirSync(uploadDir, { recursive: true })

const storage = multer.diskStorage({
    destination: (_request, _file, callback) => callback(null, uploadDir),
    filename: (_request, file, callback) => {
        const ext = file.mimetype === 'image/png' ? '.png' : '.jpg'
        const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`
        callback(null, `${unique}${ext}`)
    },
})

export const uploadProductImage = multer({
    storage,
    limits: { fileSize: 2 * 1024 * 1024 },
    fileFilter: (_request, file, callback) => {
        if (file.mimetype !== 'image/jpeg' && file.mimetype !== 'image/png') {
            callback(httpError('Допустимы только JPEG и PNG', '400'))
            return
        }
        callback(null, true)
    },
}).single('image')