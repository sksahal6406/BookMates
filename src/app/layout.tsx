import type { Metadata, Viewport } from 'next'
import { Albert_Sans, Lora } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { SpeedInsights } from '@vercel/speed-insights/next'
import './globals.css'
import { QueryProvider } from '@/lib/query/provider'
import { Providers } from './providers'

const albertSans = Albert_Sans({
  subsets: ['latin'],
  variable: '--font-albert-sans',
  display: 'swap',
})

const lora = Lora({
  subsets: ['latin'],
  variable: '--font-lora',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'ShelfShare — Share stories, not shelves',
  description: 'Peer-to-peer book borrowing platform for Ahmedabad. Find books near you, borrow with points, build a reading community.',
  keywords: ['books', 'borrow', 'share', 'Ahmedabad', 'library', 'reading'],
  authors: [{ name: 'ShelfShare' }],
  openGraph: {
    title: 'ShelfShare — Share stories, not shelves',
    description: 'Find and borrow books from neighbors in Ahmedabad.',
    type: 'website',
    locale: 'en_IN',
  },
}

export const viewport: Viewport = {
  themeColor: '#1a1a2e',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${albertSans.variable} ${lora.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-neutral-50 text-neutral-900 font-sans">
        <QueryProvider>
          <Providers>{children}</Providers>
        </QueryProvider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  )
}