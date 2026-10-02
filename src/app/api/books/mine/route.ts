import { NextResponse } from "next/server"
import { getSessionUser } from "@/lib/auth/session"
import { getUserBooks } from "@/lib/api/books"

export async function GET() {
  try {
    const session = await getSessionUser()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const books = await getUserBooks(session.id)
    return NextResponse.json({ books })
  } catch (error) {
    console.error("My books error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
