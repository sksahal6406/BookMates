import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'How BookMates collects, uses, and protects your information.',
  alternates: {
    canonical: '/privacy',
  },
}

export default function PrivacyPage() {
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
        <h1 className="font-display text-4xl font-semibold text-foreground">Privacy Policy</h1>
        <p className="mt-2 text-sm text-muted-foreground">Last updated: October 10, 2026</p>

        <div className="mt-10 space-y-10 text-foreground/90 leading-relaxed">
          <section>
            <p>
              BookMates is currently a pre-launch, independent project — we are not yet a registered company.
              This policy explains what information we collect, how we use it, and the choices you have,
              for as long as BookMates remains in this stage and beyond.
            </p>
          </section>

          <section>
            <h2 className="font-display text-2xl font-semibold text-foreground">1. What we collect</h2>
            <ul className="mt-3 list-disc pl-5 space-y-2">
              <li>Account info: name and email address.</li>
              <li>Password, stored as a one-way hash — we never store or can see your plaintext password.</li>
              <li>One-time login codes, temporarily, for sign-in and verification.</li>
              <li>Your city or general location, if you choose to provide it, to show you nearby books.</li>
              <li>Book listings you create: titles, descriptions, and photos.</li>
              <li>Points balance and transaction history on the platform.</li>
            </ul>
          </section>

          <section>
            <h2 className="font-display text-2xl font-semibold text-foreground">2. How we use it</h2>
            <ul className="mt-3 list-disc pl-5 space-y-2">
              <li>To run your account and let you list, discover, and borrow books.</li>
              <li>To match you with books and members near you.</li>
              <li>To send transactional emails — login codes, verification, password resets, and activity
                notifications.</li>
              <li>To maintain and improve the platform.</li>
            </ul>
          </section>

          <section>
            <h2 className="font-display text-2xl font-semibold text-foreground">3. Sessions and cookies</h2>
            <p className="mt-3">
              We use cookies to keep you signed in: a short-lived access token and a longer-lived refresh
              token. These are used only to maintain your session, not for advertising or tracking.
            </p>
          </section>

          <section>
            <h2 className="font-display text-2xl font-semibold text-foreground">4. What&apos;s shared with other members</h2>
            <p className="mt-3">
              When you arrange a borrow, the other member sees what&apos;s necessary to complete it — for
              example, your name and general area. We don&apos;t share your email, password, or exact address
              with other members.
            </p>
            <p className="mt-3 font-medium text-foreground">
              Please don&apos;t share anything beyond that yourself. Don&apos;t give other members your
              financial details, government ID, exact home address, or other private information — on the
              platform or when meeting in person. BookMates isn&apos;t responsible for information members
              choose to exchange with each other outside of what the platform requires, and always meet in a
              public location when handing off a book. See our{' '}
              <Link href="/terms" className="text-primary hover:text-accent font-medium">
                Terms of Service
              </Link>{' '}
              for more on meetup safety.
            </p>
          </section>

          <section>
            <h2 className="font-display text-2xl font-semibold text-foreground">5. Security</h2>
            <p className="mt-3">
              Passwords are hashed with bcrypt before storage, and we take reasonable steps to protect your
              data. That said, no method of transmission or storage is 100% secure, and we can&apos;t
              guarantee absolute security.
            </p>
          </section>

          <section>
            <h2 className="font-display text-2xl font-semibold text-foreground">6. Data retention and deletion</h2>
            <p className="mt-3">
              We keep your information while your account is active. You can request that we delete your
              account and associated data at any time by contacting us.
            </p>
          </section>

          <section>
            <h2 className="font-display text-2xl font-semibold text-foreground">7. Your rights</h2>
            <p className="mt-3">
              You can access, update, or request deletion of your personal data at any time — through your
              account settings where available, or by contacting us directly.
            </p>
          </section>

          <section>
            <h2 className="font-display text-2xl font-semibold text-foreground">8. Third-party services</h2>
            <p className="mt-3">
              We use third-party services to run BookMates, including email delivery (SMTP) to send
              transactional emails, and hosting and analytics infrastructure (Vercel). These providers process
              data on our behalf and don&apos;t use it for their own purposes.
            </p>
          </section>

          <section>
            <h2 className="font-display text-2xl font-semibold text-foreground">9. Children&apos;s privacy</h2>
            <p className="mt-3">
              BookMates is not intended for use by anyone under 18, and we don&apos;t knowingly collect data
              from children.
            </p>
          </section>

          <section>
            <h2 className="font-display text-2xl font-semibold text-foreground">10. Changes to this policy</h2>
            <p className="mt-3">
              We may update this policy as BookMates develops. We&apos;ll post the updated version here with
              a new &ldquo;Last updated&rdquo; date.
            </p>
          </section>

          <section>
            <h2 className="font-display text-2xl font-semibold text-foreground">11. Contact</h2>
            <p className="mt-3">
              Questions about this policy, or want to access/delete your data? Reach out via our{' '}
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
