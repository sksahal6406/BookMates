import { NextRequest, NextResponse, after } from "next/server"
import { z } from "zod"
import { sendContactFormNotification, sendContactConfirmationEmail } from "@/lib/auth/mailer"
import { handleApiError } from "@/lib/api/http-error"
import { clientIp, rateLimit } from "@/lib/rate-limit"

const contactSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100),
  phone: z.string().trim().max(30).optional(),
  email: z.string().email("Invalid email address"),
  message: z.string().trim().min(1, "Message is required").max(2000),
})

export async function POST(request: NextRequest) {
  try {
    // Each submission emails two inboxes, so keep it from being used to spam.
    await rateLimit("contact-ip", clientIp(request), 5, 60 * 60)
    const body = await request.json()
    const { name, phone, email, message } = contactSchema.parse(body)

    after(async () => {
      await sendContactFormNotification(name, email, message, phone ?? null).catch((err) =>
        console.error("Failed to send contact form notification:", err)
      )
      await sendContactConfirmationEmail(email, name).catch((err) =>
        console.error("Failed to send contact confirmation email:", err)
      )
    })

    return NextResponse.json({ message: "Message sent!" })
  } catch (error) {
    return handleApiError(error, "Contact form error")
  }
}
