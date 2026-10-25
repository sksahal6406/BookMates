import type { Metadata } from 'next'
import { MarketingShell } from '@/components/marketing/MarketingShell'
import { NotFoundContent } from '@/components/marketing/NotFoundContent'

export const metadata: Metadata = {
  title: 'Page not found',
  robots: { index: false, follow: false },
}

/**
 * The App Router's catch-all for a URL that matches no route at all — no
 * route group's layout is mounted in that case, so this is the only
 * not-found that needs to supply its own shell. A path that DOES match a
 * route (e.g. a page inside (marketing) calling notFound()) keeps that
 * group's layout mounted and should use a shell-less not-found.tsx inside
 * the group instead (see (marketing)/not-found.tsx) — wrapping
 * MarketingShell here too would nest it inside the group's own shell.
 */
export default function NotFound() {
  return (
    <MarketingShell>
      <NotFoundContent />
    </MarketingShell>
  )
}
