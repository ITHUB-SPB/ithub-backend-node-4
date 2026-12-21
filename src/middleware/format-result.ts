import type { Response } from 'express'

type SuccessCode = `2${number}${number}`
type ErrorCode = `${4 | 5}${number}${number}`

export function formatSuccess(response: Response, data: unknown, code: SuccessCode, meta?: unknown): void {
    response.status(Number(code)).json({
        success: true,
        data,
        ...(meta !== undefined ? { meta } : {}),
    })
}

export function formatError(response: Response, message: string, code: ErrorCode = '400', details: object = {}): void {
    response.status(Number(code)).json({
        success: false,
        error: message,
        details,
    })
}