import Link from 'next/link'

export default function Home() {
  return (
    <div className="min-h-screen bg-neutral-50">
      <header className="border-b border-neutral-200 bg-white sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <Link href="/" className="flex items-center gap-2 text-xl font-bold text-primary">
              <svg className="h-8 w-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
              </svg>
              ShelfShare
            </Link>
            <nav className="flex items-center gap-4">
              <Link href="/books" className="text-sm font-medium text-neutral-700 hover:text-primary transition-colors">
                Browse Books
              </Link>
              <Link href="/auth/login" className="text-sm font-medium text-neutral-700 hover:text-primary transition-colors">
                Sign In
              </Link>
              <Link
                href="/auth/signup"
                className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-accent transition-colors"
              >
                Get Started
              </Link>
            </nav>
          </div>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden py-20 sm:py-32 lg:py-40">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-neutral-900">
              Share stories,{' '}
              <span className="text-primary">not shelves</span>
            </h1>
            <p className="mt-6 text-lg sm:text-xl text-neutral-600 max-w-2xl mx-auto">
              Ahmedabad&apos;s peer-to-peer book borrowing platform. Find books within 3km, borrow with points,
              build your reading community.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/auth/signup"
                className="rounded-lg bg-primary px-8 py-3 text-base font-medium text-primary-foreground hover:bg-accent transition-colors w-full sm:w-auto"
              >
                Start Borrowing — Free
              </Link>
              <Link
                href="/books"
                className="rounded-lg border border-neutral-300 bg-white px-8 py-3 text-base font-medium text-neutral-700 hover:bg-neutral-50 transition-colors w-full sm:w-auto"
              >
                Explore Books Nearby
              </Link>
            </div>
          </div>
        </section>

        <section className="py-16 sm:py-24 bg-white border-y border-neutral-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="text-center p-6">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <svg className="h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-neutral-900">Discover Nearby</h3>
                <p className="mt-2 text-neutral-600">Find books within 3km radius in Ahmedabad — SG Highway, Satellite, Vastrapur, and more.</p>
              </div>

              <div className="text-center p-6">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <svg className="h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-neutral-900">Points, Not Payments</h3>
                <p className="mt-2 text-neutral-600">Refundable deposit points hold your spot. No cards, no wallets — just community trust.</p>
              </div>

              <div className="text-center p-6">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <svg className="h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M22 19a6 6 0 01-12 0v1h12v-1z" />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-neutral-900">Build Reputation</h3>
                <p className="mt-2 text-neutral-600">Earn points for lending, get verified after 3 successful transactions, become a trusted neighbor.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="py-16 sm:py-24 bg-neutral-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-3xl sm:text-4xl font-bold text-neutral-900">How it works</h2>
            <p className="mt-4 text-lg text-neutral-600 max-w-2xl mx-auto">Simple 4-step process to start sharing stories</p>
            <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {[
                { step: '01', title: 'Discover', desc: 'Open the map, see books near you, filter by genre, language, condition' },
                { step: '02', title: 'Request', desc: 'Tap a book, send a borrow request with preferred pickup time' },
                { step: '03', title: 'Meet & Scan', desc: 'Owner approves, both scan QR codes at meetup to confirm handoff' },
                { step: '04', title: 'Read & Return', desc: 'Enjoy 14 days, return the book, points refunded, leave a rating' },
              ].map((item) => (
                <div key={item.step} className="text-left p-6">
                  <div className="text-3xl font-bold text-primary/20">{item.step}</div>
                  <h3 className="mt-2 text-lg font-semibold text-neutral-900">{item.title}</h3>
                  <p className="mt-1 text-neutral-600">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-16 sm:py-24 bg-primary text-primary-foreground">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-3xl sm:text-4xl font-bold">Ready to share your library?</h2>
            <p className="mt-4 text-lg opacity-90">List your first 5 books and earn 500 bonus points. Join 100+ readers in Ahmedabad.</p>
            <Link
              href="/auth/signup"
              className="mt-8 inline-block rounded-lg bg-primary-foreground px-8 py-3 text-base font-medium text-primary hover:bg-neutral-100 transition-colors"
            >
              Create Free Account
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-neutral-200 bg-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-neutral-500 text-sm">
          <p>ShelfShare — Made for Ahmedabad readers</p>
          <p className="mt-2">No payments, just points. Community first.</p>
        </div>
      </footer>
    </div>
  )
}