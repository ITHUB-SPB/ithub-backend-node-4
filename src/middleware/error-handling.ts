import type { Request, Response, NextFunction } from 'express'
import { treeifyError, ZodError } from 'zod'
import type { ErrorWithCode } from '../types.js'

export default function (error: ErrorWithCode, _request: Request, response: Response, _next: NextFunction): void {
    if (response.headersSent) return

    if (error instanceof ZodError) {
        response.status(422).json({ success: false, error: treeifyError(error) })
        return
    }

    if (process.env['DEBUG'] === 'true') {
        console.error(error.stack)
    }

    response.status(Number(error.code || '400')).json({
        success: false,
        error: error.message,
    })
}