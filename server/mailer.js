import nodemailer from 'nodemailer'

/**
 * Builds the transport from .env.
 * - MAIL_DRY_RUN=true  -> nothing is sent; messages are printed to the server log.
 * - SMTP_HOST/USER/PASS + MAIL_TO + MAIL_FROM -> real SMTP.
 */
export function createMailer() {
  const env = process.env
  const from = env.MAIL_FROM || (env.SMTP_USER ? `"DOKO Tours & Travels" <${env.SMTP_USER}>` : '"DOKO Tours & Travels" <no-reply@localhost>')

  if (String(env.MAIL_DRY_RUN).toLowerCase() === 'true') {
    const transport = nodemailer.createTransport({ jsonTransport: true })
    return {
      mode: 'dry-run',
      ready: true,
      async send(msg) {
        const info = await transport.sendMail({ from, ...msg })
        const m = JSON.parse(info.message)
        console.log(`[mail:dry-run] to=${msg.to} subject="${m.subject}"\n${msg.text}\n`)
        return info
      },
    }
  }

  const configured = env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS && env.MAIL_TO
  if (!configured) return { mode: 'not-configured', ready: false, send: async () => { throw new Error('Mail not configured') } }

  const port = Number(env.SMTP_PORT || 587)
  const transport = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port,
    secure: env.SMTP_SECURE ? env.SMTP_SECURE === 'true' : port === 465,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    // A mail server that stops answering must not keep visitors waiting on the Send button.
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  })

  transport.verify().then(
    () => console.log(`[mail] SMTP ready (${env.SMTP_HOST}:${port})`),
    (err) => console.error(`[mail] SMTP check failed: ${err.message}`),
  )

  return {
    mode: 'smtp',
    ready: true,
    send: (msg) => transport.sendMail({ from, ...msg }),
  }
}
