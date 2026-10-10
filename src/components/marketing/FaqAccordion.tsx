'use client'

import { useState } from 'react'

/**
 * Answers stay mounted (collapsed via a 0fr→1fr grid row) rather than being
 * conditionally rendered, so the text ships in the server HTML and stays
 * crawlable while still animating open and closed.
 */
export function FaqAccordion({ faqs }: { faqs: { q: string; a: string }[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null)

  return (
    <div className="space-y-3">
      {faqs.map((faq, i) => {
        const isOpen = openIndex === i
        return (
          <div key={faq.q} className="rounded-2xl border border-border bg-card p-5 sm:p-6">
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : i)}
              aria-expanded={isOpen}
              className="flex w-full cursor-pointer items-center justify-between gap-4 text-left font-display text-base sm:text-lg font-semibold text-foreground"
            >
              {faq.q}
              <span
                className={`shrink-0 text-xl leading-none text-muted-foreground transition-transform duration-300 ${
                  isOpen ? 'rotate-45' : ''
                }`}
                aria-hidden="true"
              >
                +
              </span>
            </button>

            <div
              className={`grid transition-all duration-300 ease-out ${
                isOpen ? 'mt-3 grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
              }`}
            >
              <div className="overflow-hidden">
                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                  {faq.a}
                </p>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
