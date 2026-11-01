import type { MetadataRoute } from "next"

// Same gate as src/proxy.ts / src/app/robots.ts — while gated, every page
// but "/" redirects home, so it's the only URL worth listing.
const WAITLIST_ONLY_MODE = process.env.WAITLIST_ONLY_MODE !== "false"
const APP_URL = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/+$/, "")

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date()
  const home: MetadataRoute.Sitemap[number] = {
    url: APP_URL,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 1,
  }

  if (WAITLIST_ONLY_MODE) {
    return [home]
  }

  return [
    home,
    { url: `${APP_URL}/contact`, lastModified: now, changeFrequency: "yearly", priority: 0.5 },
    { url: `${APP_URL}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${APP_URL}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    // Public, no-login map of listed books — an onboarding/growth page, so
    // unlike /discover (the logged-in equivalent, deliberately excluded in
    // robots.ts) it's meant to be indexed.
    { url: `${APP_URL}/find-books`, lastModified: now, changeFrequency: "daily", priority: 0.6 },
  ]
}
