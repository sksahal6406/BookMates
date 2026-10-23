import { NextResponse, type NextRequest, after } from "next/server"
import { z } from "zod"
import { getSessionUser } from "@/lib/auth/session"
import { sendFeedbackNotification } from "@/lib/auth/mailer"
import { handleApiError } from "@/lib/api/http-error"
import { validateImageUpload } from "@/lib/uploads/image"
import { storeImage } from "@/lib/uploads/storage"
import { prisma } from "@/lib/prisma/client"
import { rateLimit } from "@/lib/rate-limit"

const feedbackSchema = z.object({
  type: z.enum(["bug", "suggestion", "other"]),
  message: z.string().trim().min(1, "Message is required").max(2000),
  pageUrl: z.string().trim().max(500).optional(),
})

export async function POST(request: NextRequest) {
  try {
    const session = await getSessionUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    await rateLimit("feedback", session.id, 10, 60 * 60)

    const formData = await request.formData()
    const { type, message, pageUrl } = feedbackSchema.parse({
      type: formData.get("type") ?? undefined,
      message: formData.get("message") ?? undefined,
      pageUrl: formData.get("pageUrl") || undefined,
    })

    const screenshotFile = formData.get("screenshot")
    let screenshotUrl: string | null = null
    if (screenshotFile instanceof File && screenshotFile.size > 0) {
      const { buffer, filename } = await validateImageUpload(screenshotFile)
      screenshotUrl = await storeImage("feedback", filename, buffer)
    }

    const feedback = await prisma.feedback.create({
      data: {
        userId: session.id,
        type,
        message,
        screenshotUrl,
        pageUrl: pageUrl ?? null,
      },
    })

    after(async () => {
      const profile = await prisma.userProfile.findUnique({
        where: { id: session.id },
        select: { name: true },
      })
      await sendFeedbackNotification(
        type,
        message,
        profile?.name ?? session.email,
        session.email,
        screenshotUrl,
        pageUrl ?? null
      ).catch((err) => console.error("Failed to send feedback notification:", err))
    })

    return NextResponse.json({ feedback }, { status: 201 })
  } catch (error) {
    return handleApiError(error, "Submit feedback error")
  }
}
