import type { RequestHandler } from 'express'

const logger: RequestHandler = (req, res, next) => {
  const start = Date.now()
  res.once('finish', () => {
    console.log(req.method, req.originalUrl, res.statusCode, Date.now() - start, 'ms')
  })
  next()
}

export default logger
