import nodemailer from "nodemailer"

const transport = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT ?? 1025),
  secure: process.env.SMTP_SECURE === "true",
  auth: process.env.SMTP_USER
    ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
    : undefined,
})

const FROM = process.env.SMTP_FROM ?? "BookMates <no-reply@bookmates.local>"

export async function sendEmail(to: string, subject: string, html: string, replyTo?: string) {
  console.log(`[mailer] sending "${subject}" to ${to} via ${process.env.SMTP_HOST}:${process.env.SMTP_PORT}`)
  try {
    const info = await transport.sendMail({ from: FROM, to, subject, html, replyTo })
    console.log(`[mailer] sent "${subject}" to ${to} — messageId=${info.messageId} response=${info.response}`)
  } catch (err) {
    console.error(`[mailer] FAILED sending "${subject}" to ${to}:`, err)
    throw err
  }
}

const SANS_STACK = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"
const SERIF_STACK = "Georgia,'Times New Roman',serif"

/**
 * Wraps email body markup in the BookMates brand shell (matches the palette
 * and serif/sans pairing documented in src/app/globals.css). Inline styles
 * only — email clients don't load external stylesheets.
 */
export function renderEmailLayout(bodyHtml: string): string {
  return `
<div style="background-color:#faf6ee;padding:12px 8px;font-family:${SANS_STACK};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;margin:0 auto;">
    <tr>
      <td align="center" style="padding-bottom:24px;">
        <span style="font-family:${SERIF_STACK};font-size:22px;font-weight:700;color:#bc4a26;letter-spacing:-0.02em;">BookMates</span>
      </td>
    </tr>
    <tr>
      <td style="background-color:#ffffff;border:1px solid #e6dac4;border-radius:20px;padding:20px 20px;">
        ${bodyHtml}
      </td>
    </tr>
    <tr>
      <td align="center" style="padding-top:24px;">
        <p style="margin:0;font-size:12px;color:#6b6154;">BookMates — no payments, just points, community first.</p>
      </td>
    </tr>
  </table>
</div>`
}

/** A touch target that still renders as a plain underlined link if a client strips styles. */
export function renderButton(label: string, url: string): string {
  return `
    <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto;">
      <tr>
        <td style="border-radius:9999px;background-color:#bc4a26;">
          <a href="${url}" style="display:inline-block;padding:12px 28px;font-size:14px;font-weight:600;color:#ffffff;text-decoration:none;">
            ${label}
          </a>
        </td>
      </tr>
    </table>`
}

function renderIconCircle(): string {
  return `
    <div style="width:48px;height:48px;border-radius:9999px;background-color:#2f4a3c;line-height:48px;text-align:center;">
      <span style="color:#f6efe1;font-size:20px;">&#10003;</span>
    </div>`
}

export async function sendVerificationEmail(email: string, token: string) {
  const url = `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/verify-email?token=${token}`

  const body = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td align="center" style="padding-bottom:20px;">${renderIconCircle()}</td>
      </tr>
      <tr>
        <td align="center">
          <h1 style="margin:0;font-family:${SERIF_STACK};font-size:24px;font-weight:700;color:#201c16;letter-spacing:-0.02em;">
            Verify your email
          </h1>
        </td>
      </tr>
      <tr>
        <td style="padding-top:16px;">
          <p style="margin:0;font-size:15px;line-height:1.6;color:#4a4238;text-align:center;">
            Welcome to BookMates! Confirm your email address to start borrowing and lending.
          </p>
        </td>
      </tr>
      <tr>
        <td align="center" style="padding-top:24px;">${renderButton("Verify email", url)}</td>
      </tr>
      <tr>
        <td style="padding-top:20px;">
          <p style="margin:0;font-size:12px;line-height:1.6;color:#6b6154;text-align:center;word-break:break-all;">
            Or paste this link into your browser:<br/><a href="${url}" style="color:#6b6154;">${url}</a>
          </p>
        </td>
      </tr>
      <tr>
        <td style="padding-top:20px;">
          <p style="margin:0;font-size:13px;line-height:1.6;color:#6b6154;text-align:center;">
            This link expires in 24 hours.
          </p>
        </td>
      </tr>
    </table>`

  await sendEmail(email, "Verify your BookMates email", renderEmailLayout(body))
}

export async function sendPasswordResetEmail(email: string, token: string) {
  const url = `${process.env.NEXT_PUBLIC_APP_URL}/auth/reset-password?token=${token}`

  const body = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td align="center" style="padding-bottom:20px;">${renderIconCircle()}</td>
      </tr>
      <tr>
        <td align="center">
          <h1 style="margin:0;font-family:${SERIF_STACK};font-size:24px;font-weight:700;color:#201c16;letter-spacing:-0.02em;">
            Reset your password
          </h1>
        </td>
      </tr>
      <tr>
        <td style="padding-top:16px;">
          <p style="margin:0;font-size:15px;line-height:1.6;color:#4a4238;text-align:center;">
            We received a request to reset your BookMates password.
          </p>
        </td>
      </tr>
      <tr>
        <td align="center" style="padding-top:24px;">${renderButton("Reset password", url)}</td>
      </tr>
      <tr>
        <td style="padding-top:20px;">
          <p style="margin:0;font-size:12px;line-height:1.6;color:#6b6154;text-align:center;word-break:break-all;">
            Or paste this link into your browser:<br/><a href="${url}" style="color:#6b6154;">${url}</a>
          </p>
        </td>
      </tr>
      <tr>
        <td style="padding-top:20px;">
          <p style="margin:0;font-size:13px;line-height:1.6;color:#6b6154;text-align:center;">
            If you didn't request this, you can safely ignore this email. This link expires in 1 hour.
          </p>
        </td>
      </tr>
    </table>`

  await sendEmail(email, "Reset your BookMates password", renderEmailLayout(body))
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
            Thanks for joining the BookMates waitlist — a peer-to-peer book borrowing community.
            Share your shelf, borrow nearby, no payments, just points.
          </p>
          <p style="margin:16px 0 0;font-size:15px;line-height:1.6;color:#4a4238;text-align:center;">
            We&rsquo;ll email you the moment you can create your account.
          </p>
        </td>
      </tr>
    </table>`

  await sendEmail(email, "You're on the BookMates waitlist", renderEmailLayout(body))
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
    <p style="margin:0 0 20px;font-size:14px;color:#6b6154;">A new signup came in for BookMates.</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      ${row("Name", name ?? "—")}
      ${row("Email", email)}
      ${row("City", city ?? "—")}
    </table>`

  await sendEmail(WAITLIST_NOTIFY_EMAIL, "New BookMates waitlist signup", renderEmailLayout(body))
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
    <p style="margin:0 0 20px;font-size:14px;color:#6b6154;">Someone reached out through the BookMates contact form.</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      ${row("Name", name)}
      ${row("Email", email)}
      ${phone ? row("Phone", phone) : ""}
      ${row("Message", message.replace(/\n/g, "<br/>"))}
    </table>`

  await sendEmail(CONTACT_NOTIFY_EMAIL, `BookMates contact form: ${name}`, renderEmailLayout(body))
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

  await sendEmail(email, "We got your message — BookMates", renderEmailLayout(body))
}

export async function sendOtpEmail(email: string, code: string, purpose: "register" | "login") {
  const subject =
    purpose === "register" ? "Your BookMates verification code" : "Your BookMates sign-in code"
  const heading = purpose === "register" ? "Your verification code" : "Your sign-in code"

  const body = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td align="center" style="padding-bottom:20px;">${renderIconCircle()}</td>
      </tr>
      <tr>
        <td align="center">
          <h1 style="margin:0;font-family:${SERIF_STACK};font-size:24px;font-weight:700;color:#201c16;letter-spacing:-0.02em;">
            ${heading}
          </h1>
        </td>
      </tr>
      <tr>
        <td align="center" style="padding-top:24px;">
          <span style="display:inline-block;padding:12px 28px;border-radius:14px;background-color:#faf6ee;border:1px solid #e6dac4;font-family:${SERIF_STACK};font-size:30px;font-weight:700;letter-spacing:8px;color:#201c16;">
            ${code}
          </span>
        </td>
      </tr>
      <tr>
        <td style="padding-top:24px;">
          <p style="margin:0;font-size:13px;line-height:1.6;color:#6b6154;text-align:center;">
            This code expires in 10 minutes and can only be used once. If you didn't request this, you can ignore this email.
          </p>
        </td>
      </tr>
    </table>`

  await sendEmail(email, subject, renderEmailLayout(body))
}

/**
 * Relays a reader's message to an author without exposing the author's
 * email to the reader — the reader's address goes on `replyTo` instead, so
 * the author can hit reply directly. See sendAuthorContactMessage in
 * src/lib/api/authors.ts, the only caller.
 */
export async function sendAuthorContactRelay(
  authorEmail: string,
  authorName: string,
  fromName: string,
  fromEmail: string,
  message: string
) {
  const body = `
    <h1 style="margin:0 0 4px;font-family:${SERIF_STACK};font-size:20px;font-weight:700;color:#201c16;">
      A reader reached out to you, ${authorName}
    </h1>
    <p style="margin:0 0 20px;font-size:14px;color:#6b6154;">
      Someone found your Ahmedabad Authors profile on BookMates.
    </p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td style="padding:6px 0;font-size:13px;color:#6b6154;width:80px;vertical-align:top;">From</td>
        <td style="padding:6px 0;font-size:14px;color:#201c16;font-weight:600;">${fromName}</td>
      </tr>
      <tr>
        <td style="padding:6px 0;font-size:13px;color:#6b6154;width:80px;vertical-align:top;">Message</td>
        <td style="padding:6px 0;font-size:14px;color:#201c16;font-weight:600;">${message.replace(/\n/g, "<br/>")}</td>
      </tr>
    </table>
    <p style="margin:20px 0 0;font-size:13px;line-height:1.6;color:#6b6154;">
      Just reply to this email to write back to ${fromName} directly.
    </p>`

  await sendEmail(authorEmail, `A reader reached out via your BookMates author page`, renderEmailLayout(body), fromEmail)
}

const FEEDBACK_TYPE_LABELS: Record<"bug" | "suggestion" | "other", string> = {
  bug: "Bug report",
  suggestion: "Suggestion",
  other: "Feedback",
}

export async function sendFeedbackNotification(
  type: "bug" | "suggestion" | "other",
  message: string,
  userName: string,
  userEmail: string,
  screenshotUrl: string | null,
  pageUrl: string | null
) {
  const row = (label: string, value: string) => `
    <tr>
      <td style="padding:6px 0;font-size:13px;color:#6b6154;width:80px;vertical-align:top;">${label}</td>
      <td style="padding:6px 0;font-size:14px;color:#201c16;font-weight:600;">${value}</td>
    </tr>`

  const body = `
    <h1 style="margin:0 0 4px;font-family:${SERIF_STACK};font-size:20px;font-weight:700;color:#201c16;">
      New ${FEEDBACK_TYPE_LABELS[type].toLowerCase()}
    </h1>
    <p style="margin:0 0 20px;font-size:14px;color:#6b6154;">Submitted from inside the BookMates app.</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      ${row("From", `${userName} (${userEmail})`)}
      ${pageUrl ? row("Page", pageUrl) : ""}
      ${row("Message", message.replace(/\n/g, "<br/>"))}
      ${screenshotUrl ? row("Screenshot", `<a href="${screenshotUrl}" style="color:#bc4a26;">${screenshotUrl}</a>`) : ""}
    </table>`

  await sendEmail(CONTACT_NOTIFY_EMAIL, `BookMates ${FEEDBACK_TYPE_LABELS[type]}`, renderEmailLayout(body))
}
