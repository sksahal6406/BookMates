import type { Metadata } from "next"
import { FindBooksClient } from "./FindBooksClient"

export const metadata: Metadata = {
  title: "Find a Book | BookMates",
  description:
    "Browse real books listed by readers across Ahmedabad on an interactive map — no sign-up needed to look. Found one you like? Sign up to borrow it.",
}

export default function FindBooksPage() {
  return <FindBooksClient />
}
