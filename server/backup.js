// Database copies in DATA_DIR/backups. Run by hand with: npm run backup
import 'dotenv/config'
import { readdirSync, statSync, unlinkSync } from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { BACKUP_DIR, backupTo } from './db.js'

const KEEP = 14
const DAY = 24 * 60 * 60 * 1000
const daily = () => readdirSync(BACKUP_DIR).filter((f) => /^doko-[\dTZ-]+\.db$/.test(f)).sort()

export function backupNow() {
  const file = backupTo(`doko-${new Date().toISOString().replace(/[:.]/g, '-')}.db`)
  for (const old of daily().slice(0, -KEEP)) unlinkSync(path.join(BACKUP_DIR, old))
  return file
}

export const lastBackup = () => {
  const f = daily().at(-1)
  return f ? statSync(path.join(BACKUP_DIR, f)).mtimeMs : null
}

/** One copy a day while the server runs. Before-upgrade copies are kept until you delete them. */
export function scheduleBackups() {
  const run = () => {
    if (Date.now() - (lastBackup() || 0) < DAY) return
    try {
      console.log(`[backup] ${path.basename(backupNow())}`)
    } catch (e) {
      console.error('[backup] failed:', e.message)
    }
  }
  run()
  setInterval(run, 60 * 60 * 1000).unref()
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) console.log(`Saved ${backupNow()}`)
