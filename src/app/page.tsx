import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma/client";
import { WaitlistForm } from "@/components/waitlist/WaitlistForm";

export const metadata: Metadata = {
  title: "ShelfShare — Borrow Books From Readers Near You",
  description:
    "ShelfShare is a peer-to-peer book borrowing community. Discover books from readers nearby, borrow with refundable points instead of money, and join the waitlist to be first in when we launch in your city.",
  openGraph: {
    title: "ShelfShare — Borrow Books From Readers Near You",
    description:
      "A peer-to-peer book borrowing community. Join the waitlist to be first in when we launch.",
    type: "website",
    locale: "en_IN",
  },
  twitter: {
    card: "summary",
    title: "ShelfShare — Borrow Books From Readers Near You",
    description:
      "A peer-to-peer book borrowing community. Join the waitlist to be first in when we launch.",
  },
};

const SPINES = [
  { color: "#bc4a26", rotate: -6, h: "h-40 sm:h-48" },
  { color: "#2f4a3c", rotate: 3, h: "h-52 sm:h-64" },
  { color: "#e0b256", rotate: -2, h: "h-36 sm:h-44" },
  { color: "#17140f", rotate: 5, h: "h-56 sm:h-72" },
  { color: "#9c3a1c", rotate: -4, h: "h-44 sm:h-52" },
  { color: "#6b8f7a", rotate: 2, h: "h-40 sm:h-48" },
];

const PILLARS = [
  {
    title: "Discover nearby",
    desc: "Browse books within a few kilometers of you — filter by genre, language, or condition.",
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z"
      />
    ),
  },
  {
    title: "Points, not payments",
    desc: "A refundable deposit in points holds your spot — no cards, no wallets.",
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
      />
    ),
  },
];

const STEPS = [
  {
    title: "Discover",
    desc: "Open the map, see books near you, filter by genre, language, condition.",
  },
  {
    title: "Request",
    desc: "Tap a book, send a borrow request with your preferred pickup time.",
  },
  {
    title: "Meet & confirm",
    desc: "Owner approves, you meet nearby, both confirm the handoff.",
  },
  {
    title: "Read & return",
    desc: "Enjoy the book, return it, get your points back, leave a rating.",
  },
];

export default async function WaitlistLandingPage() {
  const count = await prisma.waitlistEntry.count();

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="font-display text-xl font-semibold text-foreground">
              ShelfShare
            </div>
            <Link
              href="#waitlist"
              className="rounded-full bg-primary px-5 py-2 text-sm font-medium text-primary-foreground hover:bg-accent transition-colors"
            >
              Join waitlist
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="bg-grain relative overflow-hidden px-4 sm:px-6 lg:px-8 pt-16 pb-20 sm:pt-24 sm:pb-28">
          <div className="max-w-3xl mx-auto text-center">
            <span
              className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-1.5 text-xs font-medium text-muted-foreground shadow-sm"
              style={{ transform: "rotate(-2deg)" }}
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
              </span>
              Coming soon — help us pick the first city
            </span>

            <h1 className="font-display mt-6 text-5xl sm:text-6xl lg:text-7xl font-semibold leading-[1.05] text-foreground">
              Every book deserves
              <br />
              <span className="italic text-primary">a second reader</span>
            </h1>
            <p className="mt-6 text-lg sm:text-xl text-muted-foreground max-w-xl mx-auto">
              ShelfShare is a community-powered book borrowing platform.
              Discover books from readers near you, borrow with refundable
              points instead of money, and turn your neighborhood into a reading
              circle you can trust.
            </p>
            <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href="#waitlist"
                className="inline-block rounded-full bg-primary px-8 py-3.5 text-base font-medium text-primary-foreground hover:bg-accent transition-colors w-full sm:w-auto"
              >
                Join the waitlist
              </Link>
              <Link
                href="#how-it-works"
                className="inline-block rounded-full px-8 py-3.5 text-base font-medium text-foreground hover:text-primary transition-colors w-full sm:w-auto"
              >
                See how it works ↓
              </Link>
            </div>

            {count > 0 && (
              <p className="mt-4 text-md text-muted-foreground">
                Join {count} {count === 1 ? "reader" : "readers"} already
                waiting
              </p>
            )}
          </div>

          {/* Decorative "bookshelf" collage */}
          <div className="mt-10 sm:mt-14 max-w-2xl mx-auto flex items-end justify-center gap-3 sm:gap-4">
            {SPINES.map((s, i) => (
              <div
                key={i}
                className={`${s.h} w-9 sm:w-12 rounded-2xl shadow-lg`}
                style={{
                  backgroundColor: s.color,
                  transform: `rotate(${s.rotate}deg)`,
                }}
              />
            ))}
          </div>
        </section>

        {/* What it's about — bento grid */}
        <section className="px-4 sm:px-6 lg:px-8 py-20 sm:py-28">
          <div className="max-w-5xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 lg:grid-rows-2 gap-5">
              <div className="md:col-span-2 lg:col-span-2 lg:row-span-2 rounded-3xl bg-ink text-ink-foreground p-8 sm:p-10 flex flex-col justify-center">
                <span className="font-display italic text-primary text-lg">
                  Why ShelfShare
                </span>
                <h2 className="font-display mt-3 text-3xl sm:text-4xl font-semibold leading-tight">
                  Built on trust, not transactions.
                </h2>
                <p className="mt-4 text-ink-foreground/70 text-base sm:text-lg max-w-md">
                  Most of us own books we&apos;ve already read, sitting unused
                  on a shelf — and there are readers nearby who&apos;d love to
                  borrow exactly those books. No buying, no subscriptions, no
                  money changing hands. Just neighbors, lending to neighbors,
                  earning reputation with every exchange.
                </p>
              </div>

              {PILLARS.map((p) => (
                <div
                  key={p.title}
                  className="rounded-3xl bg-card border border-border p-7 flex flex-col justify-center"
                >
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <svg
                      className="h-5 w-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      {p.icon}
                    </svg>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-foreground">
                    {p.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-muted-foreground">
                    {p.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How it will work — dark timeline */}
        <section
          id="how-it-works"
          className="bg-ink text-ink-foreground px-4 sm:px-6 lg:px-8 py-20 sm:py-28 scroll-mt-16"
        >
          <div className="max-w-3xl mx-auto">
            <div className="text-center mb-16">
              <span className="font-display italic text-primary text-lg">
                The loop
              </span>
              <h2 className="font-display mt-3 text-3xl sm:text-4xl font-semibold">
                How it will work
              </h2>
              <p className="mt-3 text-ink-foreground/60">
                Four simple steps, from discovery to your next read
              </p>
            </div>

            <div className="relative ml-5 sm:ml-6 border-l border-ink-foreground/15">
              {STEPS.map((step, i) => (
                <div
                  key={step.title}
                  className="relative pl-10 sm:pl-12 pb-14 last:pb-0"
                >
                  <div className="font-display absolute -left-5 top-0 flex h-10 w-10 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground ring-8 ring-ink">
                    {String(i + 1).padStart(2, "0")}
                  </div>
                  <h3 className="font-display text-xl sm:text-2xl font-semibold">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-ink-foreground/60 max-w-md">
                    {step.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Waitlist CTA */}
        <section
          id="waitlist"
          className="px-4 sm:px-6 lg:px-8 py-20 sm:py-28 scroll-mt-16"
        >
          <div className="max-w-3xl mx-auto rounded-[2.5rem] bg-primary px-6 py-14 sm:px-16 sm:py-16 text-center">
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-primary-foreground">
              Be the first to know
            </h2>
            <p className="mt-3 text-primary-foreground/85 max-w-md mx-auto">
              We&apos;re building ShelfShare for readers like you. Tell us your
              city, and we&apos;ll email you the moment you can create your
              account.
            </p>

            <div className="mt-8 max-w-md mx-auto bg-card rounded-2xl p-6 sm:p-7 shadow-xl">
              <WaitlistForm />
            </div>

            {count > 0 && (
              <p className="mt-6 text-md text-primary-foreground/75">
                Join {count} {count === 1 ? "reader" : "readers"} already
                waiting
              </p>
            )}
          </div>
        </section>
      </main>

      <footer className="bg-ink text-ink-foreground/60 px-4 sm:px-6 lg:px-8 py-10">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div className="font-display text-lg font-semibold text-ink-foreground">
            ShelfShare
          </div>
          <p className="text-sm">
            Built for readers, by readers — no payments, just points, community
            first.
          </p>
        </div>
      </footer>
    </div>
  );
}
