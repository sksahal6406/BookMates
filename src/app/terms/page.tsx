import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Terms of Service',
  description: 'The terms that govern your use of BookMates.',
  alternates: {
    canonical: '/terms',
  },
}

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/60 bg-background/80 backdrop-blur-md">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center">
          <Link href="/" className="font-display text-xl font-semibold text-foreground">
            BookMates
          </Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <h1 className="font-display text-4xl font-semibold text-foreground">Terms of Service</h1>
        <p className="mt-2 text-sm text-muted-foreground">Last updated: October 10, 2026</p>

        <div className="mt-10 space-y-10 text-foreground/90 leading-relaxed">
          <section>
            <p>
              These Terms of Service (&ldquo;Terms&rdquo;) govern your use of BookMates (&ldquo;BookMates,&rdquo;
              &ldquo;we,&rdquo; &ldquo;us&rdquo;). By creating an account or otherwise using BookMates, you agree
              to these Terms. If you don&apos;t agree, please don&apos;t use the platform.
            </p>
          </section>

          <section>
            <h2 className="font-display text-2xl font-semibold text-foreground">1. What BookMates is</h2>
            <p className="mt-3">
              BookMates is a peer-to-peer book borrowing platform. Members list books they own and lend them
              to other members nearby, and borrow books in return. Instead of money, BookMates uses a
              points-based deposit system: points are a refundable placeholder used to hold a borrowing
              commitment, not a currency. Points have no cash value, cannot be purchased or sold, cannot be
              exchanged for money, and are not a payment, credit, or financial product of any kind.
            </p>
          </section>

          <section>
            <h2 className="font-display text-2xl font-semibold text-foreground">2. We are not a registered company yet</h2>
            <p className="mt-3">
              BookMates is currently an independent, pre-launch project. It is <strong>not</strong> registered
              as a company or other legal entity at this time, and nothing on this platform should be taken as
              a representation that it is. We make no claims about corporate status, regulatory registration,
              or licensing, and the platform is offered on that basis. This may change as BookMates develops,
              and these Terms will be updated if it does.
            </p>
          </section>

          <section>
            <h2 className="font-display text-2xl font-semibold text-foreground">3. Eligibility</h2>
            <p className="mt-3">
              You must be at least 18 years old to create a BookMates account and use the platform.
            </p>
          </section>

          <section>
            <h2 className="font-display text-2xl font-semibold text-foreground">4. Your account</h2>
            <p className="mt-3">
              You&apos;re responsible for keeping your login credentials secure and for all activity that
              happens under your account. Let us know right away if you believe your account has been
              compromised.
            </p>
          </section>

          <section>
            <h2 className="font-display text-2xl font-semibold text-foreground">5. How members should behave</h2>
            <ul className="mt-3 list-disc pl-5 space-y-2">
              <li>List books accurately — condition, availability, and description should be honest.</li>
              <li>Honor borrowing commitments: show up, hand books off, and return them as agreed.</li>
              <li>Don&apos;t use BookMates for fraud, harassment, or to list illegal or prohibited items.</li>
              <li>Treat other members with respect.</li>
            </ul>
          </section>

          <section>
            <h2 className="font-display text-2xl font-semibold text-foreground">6. Meetups and your safety</h2>
            <p className="mt-3 font-medium text-foreground">
              Please read this section carefully — it matters.
            </p>
            <ul className="mt-3 list-disc pl-5 space-y-2">
              <li>
                <strong>Never share private or sensitive information</strong> with other members through the
                platform or in person — this includes financial details, government ID numbers, your home
                address, or anything else you wouldn&apos;t hand to a stranger.
              </li>
              <li>
                <strong>Always meet in a public, well-lit location</strong> to exchange books — a café, library,
                or busy public spot. Avoid meeting at private residences or isolated locations.
              </li>
              <li>
                BookMates does not run background checks on members, is not present at meetups, and is not
                involved in arranging or supervising them.
              </li>
              <li>
                <strong>BookMates is not responsible</strong> for what happens during an in-person meetup,
                including but not limited to personal safety, injury, theft, lost or damaged books, or any
                dispute between members. You arrange and conduct meetups entirely at your own risk and
                discretion.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="font-display text-2xl font-semibold text-foreground">7. Content you post</h2>
            <p className="mt-3">
              You keep ownership of the photos, descriptions, and other content you post, but by posting it
              you give BookMates permission to display it on the platform. We may remove content that
              violates these Terms.
            </p>
          </section>

          <section>
            <h2 className="font-display text-2xl font-semibold text-foreground">8. No warranties, limitation of liability</h2>
            <p className="mt-3">
              BookMates is provided &ldquo;as is,&rdquo; without warranties of any kind. We don&apos;t
              guarantee the platform will be uninterrupted, error-free, or that any particular outcome
              (finding a book, a successful borrow, etc.) will occur. To the fullest extent permitted by law,
              BookMates is not liable for any loss, damage, or dispute arising from your use of the platform
              or your interactions with other members, including anything described in Section 6.
            </p>
          </section>

          <section>
            <h2 className="font-display text-2xl font-semibold text-foreground">9. Suspension and termination</h2>
            <p className="mt-3">
              We may suspend or terminate accounts that violate these Terms or put other members at risk.
            </p>
          </section>

          <section>
            <h2 className="font-display text-2xl font-semibold text-foreground">10. Changes to these Terms</h2>
            <p className="mt-3">
              We may update these Terms as BookMates develops. We&apos;ll post the updated version here with
              a new &ldquo;Last updated&rdquo; date.
            </p>
          </section>

          <section>
            <h2 className="font-display text-2xl font-semibold text-foreground">11. Contact</h2>
            <p className="mt-3">
              Questions about these Terms? Reach out via our{' '}
              <Link href="/contact" className="text-primary hover:text-accent font-medium">
                contact page
              </Link>
              .
            </p>
          </section>
        </div>
      </main>
    </div>
  )
}
