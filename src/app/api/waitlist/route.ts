import { NextRequest, NextResponse, after } from "next/server"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { prisma } from "@/lib/prisma/client"
import { sendWaitlistConfirmationEmail, sendWaitlistSignupNotification } from "@/lib/auth/mailer"

const waitlistSchema = z.object({
  email: z.string().email("Invalid email address"),
  name: z.string().trim().min(1).max(100).optional(),
  city: z.string().trim().min(1).max(100).optional(),
  source: z.string().trim().max(100).optional(),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, name, city, source } = waitlistSchema.parse(body)

    const existing = await prisma.waitlistEntry.findUnique({ where: { email } })
    if (existing) {
      return NextResponse.json({ message: "You're already on the waitlist!", alreadyJoined: true })
    }

    await prisma.waitlistEntry.create({
      data: { email, name: name ?? null, city: city ?? null, source: source ?? null },
    })

    // The landing page is statically prerendered with the signup count baked
    // in; purge it (including Vercel's edge cache) so the next visit re-renders.
    revalidatePath("/")

    // `after` keeps this serverless instance alive until these finish, instead
    // of letting a fire-and-forget promise get frozen mid-send when the
    // response goes out — which was causing emails to arrive late (flushed on
    // a later, unrelated request reusing the same warm instance) or not at
    // all. It still doesn't block the response the way `await` would.
    after(async () => {
      await sendWaitlistConfirmationEmail(email, name ?? null).catch((err) =>
        console.error("Failed to send waitlist confirmation email:", err)
      )
      await sendWaitlistSignupNotification(email, name ?? null, city ?? null).catch((err) =>
        console.error("Failed to send waitlist signup notification:", err)
      )
    })

    return NextResponse.json({ message: "You're on the waitlist!" })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation failed", details: error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    console.error("Waitlist signup error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function GET() {
  const count = await prisma.waitlistEntry.count()
  return NextResponse.json({ count })
}
