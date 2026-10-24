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

const APP_URL = (process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000').replace(/\/+$/, '')

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: {
    default: 'BookMates — Share stories, not shelves',
    template: '%s — BookMates',
  },
  description: 'Peer-to-peer book borrowing platform for Ahmedabad. Find books near you, borrow with points, build a reading community.',
  keywords: ['books', 'borrow', 'share', 'Ahmedabad', 'library', 'reading'],
  authors: [{ name: 'BookMates' }],
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'BookMates — Share stories, not shelves',
    description: 'Find and borrow books from neighbors in Ahmedabad.',
    type: 'website',
    locale: 'en_IN',
    siteName: 'BookMates',
    // TODO: drop /public/og-image.png (1200x630) and uncomment once the asset exists.
    // images: ['/og-image.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'BookMates — Share stories, not shelves',
    description: 'Find and borrow books from neighbors in Ahmedabad.',
    // TODO: same asset as openGraph.images above.
    // images: ['/og-image.png'],
  },
  // TODO: add src/app/icon.(png|svg) and src/app/apple-icon.png once final
  // favicon artwork is ready — Next picks them up automatically, no metadata needed.
}

export const viewport: Viewport = {
  themeColor: '#1a1a2e',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${albertSans.variable} ${lora.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans">
        <QueryProvider>
          <Providers>{children}</Providers>
        </QueryProvider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  )
}