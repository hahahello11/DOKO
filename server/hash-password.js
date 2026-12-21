// Usage: npm run admin:password -- "your strong password"
// Prints the ADMIN_PASSWORD_HASH line to paste into .env.
import { hashPassword } from './auth.js'

const pw = process.argv[2]
if (!pw || pw.length < 12) {
  console.error('Give a password of at least 12 characters:  npm run admin:password -- "your strong password"')
  process.exit(1)
}
console.log(`ADMIN_PASSWORD_HASH=${await hashPassword(pw)}`)
process.exit(0)
