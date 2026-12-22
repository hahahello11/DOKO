// Imported before the database, so a wrong setting stops the server before anything is touched.
import { checkConfig } from './config.js'

checkConfig()
