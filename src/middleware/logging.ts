import type { Request, Response, NextFunction } from 'express'

export default function (request: Request, response: Response, next: NextFunction): void {
    const startTime = Date.now()

    response.on('end', () => {
        const duration = Date.now() - startTime
        const debug = process.env['DEBUG'] === 'true'
        const info = {
            method: request.method,
            url: request.url,
            params: request.params,
            query: request.query,
            ...(debug ? { body: request.body as unknown } : {}),
        }
        console.info(`[${duration} ms] ${JSON.stringify(info)}`)
    })

    next()
}