import { NextResponse } from "next/server"
import { handleApiError } from "@/lib/api/http-error"
import { requireAdmin } from "@/lib/auth/admin"
import { getMessagesForAdmin } from "@/lib/api/authors"

export async function GET() {
  try {
    await requireAdmin()

    const messages = await getMessagesForAdmin()
    return NextResponse.json({ messages })
  } catch (error) {
    return handleApiError(error, "Admin list messages error")
  }
}
