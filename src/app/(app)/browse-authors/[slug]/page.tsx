import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { getPublicAuthorBySlug } from '@/lib/api/authors'
import { getSessionUser } from '@/lib/auth/session'
import { AuthorDetail } from '@/components/authors/AuthorDetail'

type Params = Promise<{ slug: string }>

export const metadata: Metadata = { robots: { index: false } }

export default async function BrowseAuthorDetailPage({ params }: { params: Params }) {
  const { slug } = await params
  const author = await getPublicAuthorBySlug(slug)
  if (!author) notFound()

  const session = await getSessionUser()

  return (
    <div className="space-y-6">
      <Link
        href="/browse-authors"
        className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:text-accent"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        All authors
      </Link>
      <AuthorDetail author={author} isLoggedIn={Boolean(session)} stickyTop="lg:top-6" />
    </div>
  )
}
