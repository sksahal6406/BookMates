import type { ReactNode } from "react";
import Link from "next/link";

export function MarketingShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-4 z-40 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto flex h-16 items-center justify-between rounded-full border border-border bg-card/90 backdrop-blur-md px-5 sm:px-6 shadow-lg shadow-ink/5">
          <Link
            href="/"
            className="font-display text-xl font-semibold text-foreground"
          >
            ShelfShare
          </Link>
          <nav className="flex items-center gap-4">
            <Link
              href="/contact"
              className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
            >
              Contact us
            </Link>
            <Link
              href="/auth/signup"
              className="rounded-full bg-secondary px-4 py-2 text-sm font-medium text-secondary-foreground hover:bg-secondary/90 transition-colors"
            >
              Get Started
            </Link>
          </nav>
        </div>
      </header>

      <main>{children}</main>

      <footer className="bg-secondary text-secondary-foreground/70 overflow-hidden">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-10">
          <div className="flex flex-col sm:flex-row gap-10 sm:gap-6 sm:justify-between">
            <div className="max-w-xs">
              <div className="font-display text-xl font-semibold text-secondary-foreground">
                ShelfShare
              </div>
              <p className="mt-3 text-sm leading-relaxed">
                A peer-to-peer book borrowing community. Discover books from
                readers nearby, borrow with refundable points instead of
                money, and turn your neighborhood into a reading circle you
                can trust.
              </p>
            </div>

            <nav className="flex flex-col gap-3">
              <span className="text-xs font-medium uppercase tracking-wide text-secondary-foreground/50">
                Links
              </span>
              <Link
                href="/auth/signup"
                className="text-sm text-secondary-foreground hover:text-secondary-foreground/80 transition-colors"
              >
                Sign up
              </Link>
              <Link
                href="/contact"
                className="text-sm text-secondary-foreground hover:text-secondary-foreground/80 transition-colors"
              >
                Contact us
              </Link>
              <a
                href="https://chat.whatsapp.com/E7kBtKvdRmVDaklnaCECXJ"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-secondary-foreground hover:text-secondary-foreground/80 transition-colors"
              >
                WhatsApp community
              </a>
              <Link
                href="/terms"
                className="text-sm text-secondary-foreground hover:text-secondary-foreground/80 transition-colors"
              >
                Terms of service
              </Link>
              <Link
                href="/privacy"
                className="text-sm text-secondary-foreground hover:text-secondary-foreground/80 transition-colors"
              >
                Privacy policy
              </Link>
            </nav>
          </div>

          <div className="mt-12 border-t border-secondary-foreground/15 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
            <p className="text-xs">No payments, just points. Community first.</p>
            <p className="text-xs">&copy; 2026 ShelfShare. All rights reserved.</p>
          </div>
        </div>

        <div
          aria-hidden="true"
          className="font-display select-none text-center text-secondary-foreground/10 font-semibold leading-none whitespace-nowrap text-[18vw] -mb-[3vw] sm:-mb-[2vw]"
        >
          ShelfShare
        </div>
      </footer>
    </div>
  );
}
