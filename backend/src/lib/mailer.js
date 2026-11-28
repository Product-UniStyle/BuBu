// Local development mailer: prints instead of sending. No SMTP in this build.
export function sendMail({ to, subject, text }) {
  console.log(`\n[mail] to: ${to}\n[mail] subject: ${subject}\n${text}\n`)
}
