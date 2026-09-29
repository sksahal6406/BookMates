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

async function sendEmail(to: string, subject: string, html: string) {
  await transport.sendMail({ from: FROM, to, subject, html })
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
  await sendEmail(
    email,
    "You're on the ShelfShare waitlist",
    `<p>Hey${name ? ` ${name}` : ""},</p>
     <p>Thanks for joining the ShelfShare waitlist! We're building a peer-to-peer book borrowing
     community, starting in Ahmedabad — share your shelf, borrow nearby, no payments, just points.</p>
     <p>We'll email you as soon as you can create your account.</p>`
  )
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
