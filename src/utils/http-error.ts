import type { ErrorWithCode } from '../types.js'

export function httpError(message: string, code: `${4 | 5}${number}${number}`): ErrorWithCode {
    const error = new Error(message) as ErrorWithCode
    error.code = code
    return error
}