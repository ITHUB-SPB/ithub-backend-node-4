import { requireUser } from '../middleware/auth.js'
import { Router } from 'express'
import { prisma } from '../prisma.js'
import { getProduct, listProducts } from '../repository/products.repository.js'
import { createProductInputSchema, getManyProductsInputSchema, productParams, updateProductInputSchema } from '../schemas/products.schema.js'
import { uploadProductImage, withImage } from '../middleware/upload.js'
import { ApiError } from '../middleware/error-handling.js'

export const productsRouter: Router = Router()

productsRouter.get('/', async (req, res) => {
  const { query } = getManyProductsInputSchema.parse(req)
  res.json({ success: true, ...await listProducts(query) })
})

productsRouter.use(requireUser)

productsRouter.get('/:id', async (req, res) => {
  const { id } = productParams.parse(req.params)
  res.json({ success: true, data: await getProduct(id) })
})

productsRouter.post('/', uploadProductImage, async (req, res) => {
  const { body } = createProductInputSchema.parse(req)
  const data = await withImage(req.file, imageUrl => prisma.product.create({
    data: { ...body, description: body.description ?? null, accountId: req.user.id, imageUrl: imageUrl ?? null }
  }))
  res.status(201).json({ success: true, data })
})

productsRouter.patch('/:id', uploadProductImage, async (req, res) => {
  const { body, params } = updateProductInputSchema.parse(req)
  const product = await getProduct(params.id)
  if (product.accountId !== req.user.id && req.user.role !== 'moderator') throw new ApiError(403, 'Это чужой товар')

  const data = await withImage(req.file, imageUrl => prisma.product.update({
    where: { id: params.id, accountId: product.accountId },
    data: {
      ...(body.name && { name: body.name }),
      ...(body.price && { price: body.price }),
      ...(body.category && { category: body.category }),
      ...(body.description !== undefined && { description: body.description }),
      ...(imageUrl && { imageUrl })
    }
  }))
  res.json({ success: true, data })
})
