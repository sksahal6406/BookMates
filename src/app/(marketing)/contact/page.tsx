import type { Metadata } from 'next'
import { ContactForm } from '@/components/contact/ContactForm'

export const metadata: Metadata = {
  title: 'Contact',
  description: 'Get in touch with the BookMates team.',
  alternates: {
    canonical: '/contact',
  },
  openGraph: {
    title: 'Contact BookMates',
    description: 'Get in touch with the BookMates team.',
    type: 'website',
  },
}

const CONTACT_EMAIL = 'shubhampatel0513@gmail.com'

export default function ContactPage() {
  return (
    <div className="px-4 sm:px-6 lg:px-8 py-20 sm:py-28">
      <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-start">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-1.5 text-xs font-medium text-muted-foreground shadow-sm">
            <span className="h-2 w-2 rounded-full bg-primary" />
            Contact
          </span>

          <h1 className="font-display mt-5 text-4xl sm:text-5xl font-semibold leading-[1.1] text-foreground">
            We&rsquo;re here to help
            <br />
            you find your <span className="italic text-primary">next read</span>
          </h1>

          <p className="mt-5 text-lg text-muted-foreground max-w-md">
            Have a question about borrowing, listing a book, or something else entirely?
            We&apos;d love to hear from you — our team typically replies within a day.
          </p>

          <div className="mt-8 rounded-3xl bg-secondary text-secondary-foreground p-6 sm:p-7 max-w-md">
            <h3 className="font-display text-xl font-semibold">Prefer email?</h3>
            <p className="mt-2 text-sm text-secondary-foreground/75">
              Reach us directly at <span className="font-medium">{CONTACT_EMAIL}</span>
            </p>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="mt-5 inline-block rounded-full bg-card px-6 py-2.5 text-sm font-medium text-secondary hover:bg-card/90 transition-colors"
            >
              Email us directly
            </a>
          </div>
        </div>

        <div className="bg-card py-8 px-6 sm:px-8 rounded-3xl border border-border">
          <ContactForm />
        </div>
      </div>
    </div>
  )
}
