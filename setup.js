import { appendFileSync, existsSync, closeSync, openSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import 'dotenv/config'

if (!process.env.DATABASE_URL) appendFileSync('.env', '\nDATABASE_URL=file:./dev.db\n')
if (!process.env.JWT_SECRET) appendFileSync('.env', '\nJWT_SECRET=' + randomBytes(48).toString('hex') + '\n')
if (!process.env.DEBUG) appendFileSync('.env', '\nDEBUG=false\n')
if (!existsSync('dev.db')) closeSync(openSync('dev.db', 'wx'))
