import type { Metadata } from 'next'
import { NotFoundContent } from '@/components/marketing/NotFoundContent'

export const metadata: Metadata = {
  title: 'Page not found',
  robots: { index: false, follow: false },
}

// No MarketingShell here — (marketing)/layout.tsx already supplies one and
// stays mounted around this when a page inside the group calls notFound().
// See src/app/not-found.tsx.
export default function MarketingNotFound() {
  return <NotFoundContent />
}
