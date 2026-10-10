import nodemailer from "nodemailer"

const transport = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT ?? 1025),
  secure: process.env.SMTP_SECURE === "true",
  auth: process.env.SMTP_USER
    ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
    : undefined,
})

const FROM = process.env.SMTP_FROM ?? "ShelfShare <no-reply@shelfshare.local>"

export async function sendEmail(to: string, subject: string, html: string) {
  console.log(`[mailer] sending "${subject}" to ${to} via ${process.env.SMTP_HOST}:${process.env.SMTP_PORT}`)
  try {
    const info = await transport.sendMail({ from: FROM, to, subject, html })
    console.log(`[mailer] sent "${subject}" to ${to} — messageId=${info.messageId} response=${info.response}`)
  } catch (err) {
    console.error(`[mailer] FAILED sending "${subject}" to ${to}:`, err)
    throw err
  }
}

const SANS_STACK = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"
const SERIF_STACK = "Georgia,'Times New Roman',serif"

/**
 * Wraps email body markup in the ShelfShare brand shell (matches the palette
 * and serif/sans pairing documented in src/app/globals.css). Inline styles
 * only — email clients don't load external stylesheets.
 */
export function renderEmailLayout(bodyHtml: string): string {
  return `
<div style="background-color:#faf6ee;padding:40px 16px;font-family:${SANS_STACK};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;margin:0 auto;">
    <tr>
      <td align="center" style="padding-bottom:24px;">
        <span style="font-family:${SERIF_STACK};font-size:22px;font-weight:700;color:#bc4a26;letter-spacing:-0.02em;">ShelfShare</span>
      </td>
    </tr>
    <tr>
      <td style="background-color:#ffffff;border:1px solid #e6dac4;border-radius:20px;padding:36px 32px;">
        ${bodyHtml}
      </td>
    </tr>
    <tr>
      <td align="center" style="padding-top:24px;">
        <p style="margin:0;font-size:12px;color:#6b6154;">ShelfShare — no payments, just points, community first.</p>
      </td>
    </tr>
  </table>
</div>`
}

export async function sendVerificationEmail(email: string, token: string) {
  const url = `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/verify-email?token=${token}`
  await sendEmail(
    email,
    "Verify your ShelfShare email",
    `<p>Welcome to ShelfShare! Please verify your email address:</p>
     <p><a href="${url}">${url}</a></p>
     <p>This link expires in 24 hours.</p>`
  )
}

export async function sendPasswordResetEmail(email: string, token: string) {
  const url = `${process.env.NEXT_PUBLIC_APP_URL}/auth/reset-password?token=${token}`
  await sendEmail(
    email,
    "Reset your ShelfShare password",
    `<p>We received a request to reset your ShelfShare password.</p>
     <p><a href="${url}">${url}</a></p>
     <p>If you didn't request this, you can safely ignore this email. This link expires in 1 hour.</p>`
  )
}

export async function sendWaitlistConfirmationEmail(email: string, name: string | null) {
  const body = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td align="center" style="padding-bottom:20px;">
          <div style="width:48px;height:48px;border-radius:9999px;background-color:#2f4a3c;line-height:48px;text-align:center;">
            <span style="color:#f6efe1;font-size:20px;">&#10003;</span>
          </div>
        </td>
      </tr>
      <tr>
        <td align="center">
          <h1 style="margin:0;font-family:${SERIF_STACK};font-size:24px;font-weight:700;color:#201c16;letter-spacing:-0.02em;">
            You&rsquo;re on the list${name ? `, ${name}` : ""}!
          </h1>
        </td>
      </tr>
      <tr>
        <td style="padding-top:16px;">
          <p style="margin:0;font-size:15px;line-height:1.6;color:#4a4238;text-align:center;">
            Thanks for joining the ShelfShare waitlist — a peer-to-peer book borrowing community.
            Share your shelf, borrow nearby, no payments, just points.
          </p>
          <p style="margin:16px 0 0;font-size:15px;line-height:1.6;color:#4a4238;text-align:center;">
            We&rsquo;ll email you the moment you can create your account.
          </p>
        </td>
      </tr>
    </table>`

  await sendEmail(email, "You're on the ShelfShare waitlist", renderEmailLayout(body))
}

const WAITLIST_NOTIFY_EMAIL = "sanket13052004@gmail.com"

export async function sendWaitlistSignupNotification(
  email: string,
  name: string | null,
  city: string | null
) {
  const row = (label: string, value: string) => `
    <tr>
      <td style="padding:6px 0;font-size:13px;color:#6b6154;width:80px;">${label}</td>
      <td style="padding:6px 0;font-size:14px;color:#201c16;font-weight:600;">${value}</td>
    </tr>`

  const body = `
    <h1 style="margin:0 0 4px;font-family:${SERIF_STACK};font-size:20px;font-weight:700;color:#201c16;">
      Someone joined the waitlist
    </h1>
    <p style="margin:0 0 20px;font-size:14px;color:#6b6154;">A new signup came in for ShelfShare.</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      ${row("Name", name ?? "—")}
      ${row("Email", email)}
      ${row("City", city ?? "—")}
    </table>`

  await sendEmail(WAITLIST_NOTIFY_EMAIL, "New ShelfShare waitlist signup", renderEmailLayout(body))
}

const CONTACT_NOTIFY_EMAIL = "shubhampatel0513@gmail.com"

export async function sendContactFormNotification(
  name: string,
  email: string,
  message: string,
  phone: string | null = null
) {
  const row = (label: string, value: string) => `
    <tr>
      <td style="padding:6px 0;font-size:13px;color:#6b6154;width:80px;vertical-align:top;">${label}</td>
      <td style="padding:6px 0;font-size:14px;color:#201c16;font-weight:600;">${value}</td>
    </tr>`

  const body = `
    <h1 style="margin:0 0 4px;font-family:${SERIF_STACK};font-size:20px;font-weight:700;color:#201c16;">
      New contact form submission
    </h1>
    <p style="margin:0 0 20px;font-size:14px;color:#6b6154;">Someone reached out through the ShelfShare contact form.</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      ${row("Name", name)}
      ${row("Email", email)}
      ${phone ? row("Phone", phone) : ""}
      ${row("Message", message.replace(/\n/g, "<br/>"))}
    </table>`

  await sendEmail(CONTACT_NOTIFY_EMAIL, `ShelfShare contact form: ${name}`, renderEmailLayout(body))
}

export async function sendContactConfirmationEmail(email: string, name: string) {
  const body = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td align="center" style="padding-bottom:20px;">
          <div style="width:48px;height:48px;border-radius:9999px;background-color:#2f4a3c;line-height:48px;text-align:center;">
            <span style="color:#f6efe1;font-size:20px;">&#10003;</span>
          </div>
        </td>
      </tr>
      <tr>
        <td align="center">
          <h1 style="margin:0;font-family:${SERIF_STACK};font-size:24px;font-weight:700;color:#201c16;letter-spacing:-0.02em;">
            Thanks for reaching out, ${name}!
          </h1>
        </td>
      </tr>
      <tr>
        <td style="padding-top:16px;">
          <p style="margin:0;font-size:15px;line-height:1.6;color:#4a4238;text-align:center;">
            We&rsquo;ve received your message and will get back to you as soon as we can.
          </p>
        </td>
      </tr>
    </table>`

  await sendEmail(email, "We got your message — ShelfShare", renderEmailLayout(body))
}

export async function sendOtpEmail(email: string, code: string, purpose: "register" | "login") {
  const subject =
    purpose === "register" ? "Your ShelfShare verification code" : "Your ShelfShare sign-in code"
  await sendEmail(
    email,
    subject,
    `<p>Your one-time code is:</p>
     <p style="font-size:28px;font-weight:bold;letter-spacing:6px;">${code}</p>
     <p>This code expires in 10 minutes and can only be used once. If you didn't request this, you can ignore this email.</p>`
  )
}
