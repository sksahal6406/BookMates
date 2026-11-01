import type { Metadata } from "next";
import Link from "next/link";
import { HowItWorksScroll } from "@/components/marketing/HowItWorksScroll";
import { FaqAccordion } from "@/components/marketing/FaqAccordion";
import { Reveal } from "@/components/ui/Reveal";

export const metadata: Metadata = {
  title: {
    absolute: "BookMates — Share stories, not shelves",
  },
  description:
    "BookMates is Ahmedabad's peer-to-peer book borrowing platform. Discover books from readers nearby, borrow with refundable points instead of money, and build your reading community.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "BookMates — Share stories, not shelves",
    description:
      "Ahmedabad's peer-to-peer book borrowing platform. Find books near you, borrow with points.",
    type: "website",
    locale: "en_IN",
  },
  twitter: {
    card: "summary",
    title: "BookMates — Share stories, not shelves",
    description:
      "Ahmedabad's peer-to-peer book borrowing platform. Find books near you, borrow with points.",
  },
};

const FAQS = [
  {
    q: "What is BookMates?",
    a: "BookMates is a peer-to-peer book borrowing platform. List books you own, discover books from readers near you, and borrow with refundable points instead of money.",
  },
  {
    q: "How do the points work — do I pay real money?",
    a: "No. Points are a refundable deposit that holds your borrowing commitment, not a currency. They have no cash value and can't be bought, sold, or exchanged for money.",
  },
  {
    q: "How do I get started?",
    a: "Sign up and you'll get 500 points instantly. From there you can list a book from your shelf or browse books near you to borrow.",
  },
  {
    q: "Is it safe to meet other members?",
    a: "Always meet in a public, well-lit location to hand off or pick up a book. BookMates doesn't run background checks on members or supervise meetups, so use the same judgment you'd use meeting anyone new.",
  },
  {
    q: "What if a book is lost, damaged, or someone doesn't show up?",
    a: "BookMates isn't a party to any exchange between members — we don't mediate disputes, insure books, or guarantee outcomes. Treat every borrow with the care and trust you'd want in return.",
  },
  {
    q: "Where is BookMates available?",
    a: "BookMates is live in Ahmedabad now, with more cities planned as the community grows.",
  },
  {
    q: "Is my personal data safe?",
    a: "We hash passwords, never share your email or exact address with other members, and only use your data to run the platform. See our Privacy Policy for details.",
  },
  {
    q: "Is BookMates a registered company?",
    a: "Not yet — BookMates is currently an independent, pre-launch project, not a registered company or legal entity. We'll update this as that changes.",
  },
];

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Organization",
            name: "BookMates",
            url: (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/+$/, ""),
            description:
              "Ahmedabad's peer-to-peer book borrowing platform. Find books near you, borrow with refundable points instead of money.",
          }),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: "BookMates",
            url: (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/+$/, ""),
          }),
        }}
      />

      <section className="relative overflow-hidden px-4 sm:px-6 lg:px-8 py-20 sm:py-28 lg:py-32">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-14 lg:gap-16 items-center">
          <div className="text-center lg:text-left">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-1.5 text-xs font-medium text-muted-foreground shadow-sm">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
              </span>
              Now live in Ahmedabad
            </span>

            <h1 className="font-display mt-6 text-4xl sm:text-5xl lg:text-6xl font-semibold leading-[1.05] text-foreground">
              Every book deserves
              <br />
              <span className="italic text-primary">a second reader</span>
            </h1>
            <p className="mt-6 text-lg sm:text-xl text-muted-foreground max-w-xl mx-auto lg:mx-0">
              BookMates is a community-powered book borrowing platform.
              Discover books from readers near you, borrow with refundable
              points instead of money, and turn your neighborhood into a reading
              circle you can trust.
            </p>
            <div className="mt-9 flex items-center justify-center lg:justify-start">
              <Link
                href="/find-books"
                className="rounded-full bg-secondary px-8 py-3.5 text-base font-medium text-secondary-foreground hover:bg-secondary/90 transition-colors w-full sm:w-auto text-center"
              >
                Find Your Book Now! 
              </Link>
            </div>

            <div className="mt-9 flex items-center justify-center lg:justify-start gap-3">
              <p className="text-sm text-muted-foreground">
                Be among the first readers building BookMates in Ahmedabad
              </p>
            </div>
          </div>

          <div className="relative mt-4 lg:mt-0">
            <div className="flex items-end justify-center gap-3 sm:gap-4">
              {[
                { color: "#bc4a26", rotate: -6, h: "h-32 sm:h-40" },
                { color: "#2f4a3c", rotate: 3, h: "h-44 sm:h-56" },
                { color: "#e0b256", rotate: -2, h: "h-28 sm:h-36" },
                { color: "#17140f", rotate: 5, h: "h-48 sm:h-64" },
                { color: "#9c3a1c", rotate: -4, h: "h-36 sm:h-44" },
                { color: "#6b8f7a", rotate: 2, h: "h-32 sm:h-40" },
              ].map((s, i) => (
                <div
                  key={i}
                  className={`${s.h} w-8 sm:w-11 rounded-2xl shadow-lg`}
                  style={{
                    backgroundColor: s.color,
                    transform: `rotate(${s.rotate}deg)`,
                  }}
                />
              ))}
            </div>

            <div
              className="absolute -bottom-6 left-2 sm:left-6 max-w-[230px] rounded-2xl bg-card shadow-xl p-4"
              style={{ transform: "rotate(-3deg)" }}
            >
              <div className="flex items-center gap-2.5">
                <div
                  className="h-8 w-8 shrink-0 rounded-full flex items-center justify-center text-xs font-semibold text-white"
                  style={{ backgroundColor: "#bc4a26" }}
                >
                  R
                </div>
                <p className="text-sm font-medium text-foreground leading-snug">
                  Just borrowed &ldquo;Atomic Habits&rdquo;!
                </p>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                — Riya, Satellite
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="px-4 sm:px-6 lg:px-8 py-20 sm:py-28">
        <Reveal className="max-w-5xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div
              className="rounded-3xl bg-card border border-border p-7 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg"
              style={{ transform: "rotate(-1.5deg)" }}
            >
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <svg
                  className="h-6 w-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                </svg>
              </div>
              <h3 className="font-display text-lg font-semibold text-foreground">
                Discover Nearby
              </h3>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Find books within 3, 5, or 10km in Ahmedabad — SG Highway,
                Satellite, Vastrapur, and more.
              </p>
            </div>

            <div
              className="rounded-3xl bg-card border border-border p-7 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg"
              style={{ transform: "rotate(1deg)" }}
            >
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/10 text-accent">
                <svg
                  className="h-6 w-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
              </div>
              <h3 className="font-display text-lg font-semibold text-foreground">
                Points, Not Payments
              </h3>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Refundable deposit points hold your spot. No cards, no wallets —
                just community trust.
              </p>
            </div>

            <div
              className="rounded-3xl bg-secondary text-secondary-foreground border border-border p-7 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg "
              style={{ transform: "rotate(-1deg)" }}
            >
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary-foreground/15 text-secondary-foreground">
                <svg
                  className="h-6 w-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M2.25 18L9 11.25l4.306 4.306a11.95 11.95 0 015.814-5.518l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.94"
                  />
                </svg>
              </div>
              <h3 className="font-display text-lg font-semibold ">
                Lend &amp; Earn
              </h3>
              <p className="mt-1.5 text-sm">
                Earn bonus points every time you lend a book — the more you
                share, the more you can borrow.
              </p>
            </div>

            <div
              className="block rounded-3xl bg-card border border-border p-7 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg"
              style={{ transform: "rotate(1.5deg)" }}
            >
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary/10 text-secondary">
                <svg
                  className="h-6 w-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10"
                  />
                </svg>
              </div>
              <h3 className="font-display text-lg font-semibold text-foreground">
                Meet Local Authors
              </h3>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Browse Ahmedabad&apos;s authors, poets and storytellers — or
                get listed yourself and let readers reach out to you.
              </p>
             
            </div>
          </div>
        </Reveal>
      </section>

      <section id="how-it-works" className="px-4 sm:px-6 lg:px-8 py-12 sm:py-16 scroll-mt-16">
        <div className="max-w-5xl mx-auto">
          <Reveal className="text-center mb-10 lg:mb-12">
            <span className="font-display italic text-primary text-lg">The loop</span>
            <h2 className="font-display mt-3 text-3xl sm:text-4xl font-semibold text-foreground">
              How it works
            </h2>
            <p className="mt-3 text-muted-foreground">
              From listing a book to getting your points back — the whole loop
            </p>
          </Reveal>

          <HowItWorksScroll />
        </div>
      </section>

      <section id="faq" className="px-4 sm:px-6 lg:px-8 py-20 sm:py-28">
        <Reveal className="max-w-3xl mx-auto">
          <div className="text-center mb-12">
            <span className="font-display italic text-primary text-lg">
              Questions
            </span>
            <h2 className="font-display mt-3 text-3xl sm:text-4xl font-semibold text-foreground">
              Frequently asked questions
            </h2>
          </div>

          <FaqAccordion faqs={FAQS} />
        </Reveal>

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: FAQS.map((faq) => ({
                "@type": "Question",
                name: faq.q,
                acceptedAnswer: {
                  "@type": "Answer",
                  text: faq.a,
                },
              })),
            }),
          }}
        />
      </section>

      <section className="px-4 sm:px-6 lg:px-8 py-20 sm:py-28">
        <Reveal className="max-w-5xl mx-auto relative isolate overflow-hidden rounded-[2.5rem] bg-ink">
          <div className="bg-grain absolute inset-0 opacity-30" />

          <div className="relative grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-10 lg:gap-16 items-center px-6 py-14 sm:px-12 sm:py-20 lg:py-24">
            <div>
              <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold leading-[1.1] text-ink-foreground">
                Your next great read starts here.
              </h2>
              <p className="mt-4 text-ink-foreground/70 max-w-md">
                Sign up and get 500 points instantly. Join readers in Ahmedabad
                who&apos;d rather share a shelf than fill a landfill.
              </p>

              <Link
                href="/auth/signup"
                className="mt-8 inline-flex items-center gap-2 rounded-full bg-card px-7 py-3.5 text-base font-medium text-ink hover:bg-card/90 transition-colors"
              >
                Get started
                <span aria-hidden="true">→</span>
              </Link>
            </div>

            <div
              className="bg-card rounded-3xl shadow-xl p-6 max-w-xs lg:justify-self-end"
              style={{ transform: "rotate(2deg)" }}
            >
              <svg
                className="h-7 w-7 text-primary"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M7.17 6C4.86 6 3 7.86 3 10.17c0 2.04 1.46 3.74 3.39 4.1-.1 1.6-.83 2.95-2.2 3.73a.75.75 0 00.37 1.4c3.07 0 5.76-2.3 5.76-6.23V10.17C10.32 7.86 9.48 6 7.17 6zm10 0c-2.31 0-4.17 1.86-4.17 4.17 0 2.04 1.46 3.74 3.39 4.1-.1 1.6-.83 2.95-2.2 3.73a.75.75 0 00.37 1.4c3.07 0 5.76-2.3 5.76-6.23V10.17C20.32 7.86 19.48 6 17.17 6z" />
              </svg>
              <p className="font-display mt-3 text-lg leading-snug text-foreground">
                Books are a uniquely portable magic.
              </p>
              <p className="mt-3 text-sm font-medium text-muted-foreground">
                Stephen King
              </p>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
