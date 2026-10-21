'use client'

import { useEffect, useRef, useState } from 'react'

const STEPS = [
  {
    title: 'List your book',
    desc: 'Add a book from your shelf — title, condition, a photo, and your deposit in points.',
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25"
      />
    ),
  },
  {
    title: 'Discover & request',
    desc: 'Browse books within 3, 5, or 10km and send a borrow request to the owner.',
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
      />
    ),
  },
  {
    title: 'Agree on a meetup',
    desc: 'Chat with the owner, pick a public, well-lit spot and time that works for both of you.',
    icon: (
      <>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z"
        />
      </>
    ),
  },
  {
    title: 'Scan to confirm pickup',
    desc: 'Meet up, scan the handoff QR code together, and the loan officially begins.',
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9M20.25 20.25h-4.5m4.5 0v-4.5m0 4.5L15 15"
      />
    ),
  },
  {
    title: 'Return & get refunded',
    desc: 'Meet again, scan the return code, and your deposit points are refunded automatically.',
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99"
      />
    ),
  },
]

function StepCard({ index }: { index: number }) {
  const step = STEPS[index]
  return (
    <div className="relative overflow-hidden rounded-3xl bg-ink text-ink-foreground p-8 sm:p-10 h-96 flex flex-col justify-between shrink-0 w-[82vw] sm:w-105">
      <div className="bg-grain absolute inset-0 opacity-20" />
      <span className="relative font-display text-7xl font-semibold text-primary leading-none">
        {String(index + 1).padStart(2, '0')}
      </span>
      <div className="relative">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink-foreground/10 text-ink-foreground">
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {step.icon}
            </svg>
          </div>
          <h4 className="font-display text-2xl font-semibold">{step.title}</h4>
        </div>
        <p className="mt-3 text-ink-foreground/70">{step.desc}</p>
      </div>
    </div>
  )
}

const TRACK_VH_PER_STEP = 55

export function HowItWorksScroll() {
  const wrapperRef = useRef<HTMLDivElement>(null)
  const viewportRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const [translateX, setTranslateX] = useState(0)

  useEffect(() => {
    function update() {
      const wrapper = wrapperRef.current
      const viewport = viewportRef.current
      const track = trackRef.current
      if (!wrapper || !viewport || !track) return

      const maxScroll = track.scrollWidth - viewport.clientWidth
      const scrollableHeight = wrapper.offsetHeight - viewport.offsetHeight

      if (maxScroll <= 0 || scrollableHeight <= 0) {
        setTranslateX(0)
        return
      }

      const scrolled = -wrapper.getBoundingClientRect().top
      const progress = Math.min(Math.max(scrolled / scrollableHeight, 0), 1)
      setTranslateX(-progress * maxScroll)
    }

    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  return (
    <>
      {/* Desktop: vertical scroll drives horizontal pan through the cards,
          pinned until the last card clears the viewport, then normal
          vertical scroll resumes. */}
      <div
        ref={wrapperRef}
        className="hidden lg:block relative"
        style={{ height: `${STEPS.length * TRACK_VH_PER_STEP}vh` }}
      >
        <div ref={viewportRef} className="sticky top-32 overflow-hidden">
          <div
            ref={trackRef}
            className="flex gap-6 will-change-transform"
            style={{ transform: `translateX(${translateX}px)` }}
          >
            {STEPS.map((_, i) => (
              <StepCard key={STEPS[i].title} index={i} />
            ))}
          </div>
        </div>
      </div>

      {/* Mobile/tablet: native horizontal swipe, no scroll hijacking */}
      <div className="lg:hidden -mx-4 sm:-mx-6 px-4 sm:px-6 flex gap-4 overflow-x-auto snap-x snap-mandatory pb-2">
        {STEPS.map((step, i) => (
          <div
            key={step.title}
            className="relative overflow-hidden rounded-3xl bg-ink text-ink-foreground p-6 shrink-0 w-[80vw] snap-start"
          >
            <div className="bg-grain absolute inset-0 opacity-20" />
            <span className="relative font-display text-5xl font-semibold text-primary leading-none">
              {String(i + 1).padStart(2, '0')}
            </span>
            <div className="relative mt-5">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink-foreground/10 text-ink-foreground">
                  <svg className="h-4.5 w-4.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    {step.icon}
                  </svg>
                </div>
                <h4 className="font-display text-xl font-semibold">{step.title}</h4>
              </div>
              <p className="mt-2 text-sm text-ink-foreground/70">{step.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </>
  )
}
