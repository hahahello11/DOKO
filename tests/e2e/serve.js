// The live server on an empty throwaway data folder. Never touches server/data or .env.
import { scryptSync } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { ADMIN } from './admin-account.js'

const dir = mkdtempSync(path.join(tmpdir(), 'doko-e2e-'))
const salt = Buffer.from('only-for-tests!!')
Object.assign(process.env, {
  DATA_DIR: dir, DB_PATH: path.join(dir, 'doko.db'), SITE_URL: `http://localhost:${process.env.PORT}`, TRUST_PROXY: '1',
  MAIL_DRY_RUN: 'true', MAIL_TO: 'owner@example.com', MAIL_FROM: 'site@example.com',
  ADMIN_EMAIL: ADMIN.email, ADMIN_PASSWORD_HASH: `scrypt$${salt.toString('base64')}$${scryptSync(ADMIN.password, salt, 64).toString('base64')}`,
})
process.on('exit', () => {
  try {
    rmSync(dir, { recursive: true, force: true })
  } catch {
    /* the database file is still open on Windows: the system clears its temp folder */
  }
})
await import('../../server/index.js')
// The sample tours have the prices, lengths and dates that many tests need.
const { db } = await import('../../server/db.js')
db.exec('UPDATE journeys SET published = 1')
