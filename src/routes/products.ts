import { Router, type Request, type Response, type NextFunction } from 'express'
import * as z from 'zod'

import { productsRepository } from '../repository/products.repository.js'
import { formatSuccess } from '../middleware/format-result.js'
import { requireAuth } from '../middleware/auth.js'
import { uploadProductImage } from '../middleware/upload.js'
import { httpError } from '../utils/http-error.js'
import { getManyProductsInputSchema, createProductInputSchema, updateProductInputSchema } from '../schemas/products.schema.js'

export const productsRouter = Router()

productsRouter.get('/', async (request: Request, response: Response, next: NextFunction) => {
    try {
        const input = z.parse(getManyProductsInputSchema, request)
        const result = await productsRepository.getAll(input)
        formatSuccess(response, result.data, '200', result.meta)
    } catch (error) {
        next(error)
    }
})

productsRouter.get('/:id', requireAuth, async (request: Request, response: Response, next: NextFunction) => {
    try {
        const id = z.coerce.number().int().positive().parse(request.params['id'])
        const product = await productsRepository.getOne(id)
        formatSuccess(response, product, '200')
    } catch (error) {
        next(error)
    }
})

productsRouter.post('/', requireAuth, uploadProductImage, async (request: Request, response: Response, next: NextFunction) => {
    try {
        const input = z.parse(createProductInputSchema, {
            headers: request.headers,
            body: request.body,
        })

        const imageUrl = request.file ? `/static/${request.file.filename}` : null
        const created = await productsRepository.add({
            ...input,
            accountId: request.user!.id,
            imageUrl,
        })

        formatSuccess(response, created, '201')
    } catch (error) {
        next(error)
    }
})

productsRouter.patch('/:id', requireAuth, uploadProductImage, async (request: Request, response: Response, next: NextFunction) => {
    try {
        const input = z.parse(updateProductInputSchema, {
            headers: request.headers,
            params: request.params,
            body: request.body,
        })

        const existing = await productsRepository.getOne(input.params.id)

        if (request.user!.role !== 'moderator' && existing.accountId !== request.user!.id) {
            throw httpError('Нет прав на изменение этого товара', '403')
        }

        const imageUrl = request.file ? `/static/${request.file.filename}` : undefined
        const updateData = imageUrl !== undefined
            ? { ...input, accountId: existing.accountId, imageUrl }
            : { ...input, accountId: existing.accountId }

        const updated = await productsRepository.update(input.params.id, updateData)
        formatSuccess(response, updated, '200')
    } catch (error) {
        next(error)
    }
})