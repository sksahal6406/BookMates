"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";

export function MarketingShell({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-4 z-40 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto rounded-3xl sm:rounded-full border border-border bg-card/90 backdrop-blur-md shadow-lg shadow-ink/5">
          <div className="flex h-16 items-center justify-between px-5 sm:px-6">
            <Link
              href="/"
              className="font-display text-xl font-semibold text-foreground"
              onClick={() => setMenuOpen(false)}
            >
              BookMates
            </Link>
            <nav className="hidden sm:flex items-center gap-4">
              <Link
                href="/find-books"
                className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
              >
                Find a book
              </Link>
              <Link
                href="/authors"
                className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
              >
                Authors
              </Link>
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
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              className="sm:hidden inline-flex items-center justify-center rounded-full p-2 text-foreground hover:bg-muted transition-colors"
            >
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>

          {menuOpen && (
            <nav className="sm:hidden flex flex-col gap-2 px-5 pb-5 pt-1">
              <Link
                href="/find-books"
                onClick={() => setMenuOpen(false)}
                className="w-full rounded-full px-4 py-2 text-center text-sm font-medium text-muted-foreground hover:text-primary hover:bg-muted transition-colors"
              >
                Find a book
              </Link>
              <Link
                href="/authors"
                onClick={() => setMenuOpen(false)}
                className="w-full rounded-full px-4 py-2 text-center text-sm font-medium text-muted-foreground hover:text-primary hover:bg-muted transition-colors"
              >
                Authors
              </Link>
              <Link
                href="/contact"
                onClick={() => setMenuOpen(false)}
                className="w-full rounded-full px-4 py-2 text-center text-sm font-medium text-muted-foreground hover:text-primary hover:bg-muted transition-colors"
              >
                Contact us
              </Link>
              <Link
                href="/auth/signup"
                onClick={() => setMenuOpen(false)}
                className="w-full rounded-full bg-secondary px-4 py-2 text-center text-sm font-medium text-secondary-foreground hover:bg-secondary/90 transition-colors"
              >
                Get Started
              </Link>
            </nav>
          )}
        </div>
      </header>

      <main>{children}</main>

      <footer className="bg-secondary text-secondary-foreground/70 overflow-hidden">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-10">
          <div className="flex flex-col sm:flex-row gap-10 sm:gap-6 sm:justify-between">
            <div className="max-w-xs">
              <div className="font-display text-xl font-semibold text-secondary-foreground">
                BookMates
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
                href="/find-books"
                className="text-sm text-secondary-foreground hover:text-secondary-foreground/80 transition-colors"
              >
                Find a book
              </Link>
              <Link
                href="/authors"
                className="text-sm text-secondary-foreground hover:text-secondary-foreground/80 transition-colors"
              >
                Ahmedabad Authors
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
            <p className="text-xs">&copy; 2026 BookMates. All rights reserved.</p>
          </div>
        </div>

        <div
          aria-hidden="true"
          className="font-display select-none text-center text-secondary-foreground/10 font-semibold leading-none whitespace-nowrap text-[18vw] -mb-[3vw] sm:-mb-[2vw]"
        >
          BookMates
        </div>
      </footer>
    </div>
  );
}
