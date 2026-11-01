import type { MetadataRoute } from "next"
import { getApprovedAuthorSlugs } from "@/lib/api/authors"

// Same gate as src/proxy.ts / src/app/robots.ts — while gated, every page
// but "/" redirects home, so it's the only URL worth listing.
const WAITLIST_ONLY_MODE = process.env.WAITLIST_ONLY_MODE !== "false"
const APP_URL = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/+$/, "")

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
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

  // Only ever approved authors — getApprovedAuthorSlugs hardcodes that filter
  // (src/lib/api/authors.ts), so a pending/rejected profile can't leak in here.
  const authorSlugs = await getApprovedAuthorSlugs()

  return [
    home,
    { url: `${APP_URL}/contact`, lastModified: now, changeFrequency: "yearly", priority: 0.5 },
    { url: `${APP_URL}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${APP_URL}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${APP_URL}/authors`, lastModified: now, changeFrequency: "weekly", priority: 0.6 },
    ...authorSlugs.map(({ slug, updatedAt }) => ({
      url: `${APP_URL}/authors/${slug}`,
      lastModified: updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.5,
    })),
    // Public, no-login map of listed books — an onboarding/growth page, so
    // unlike /discover (the logged-in equivalent, deliberately excluded in
    // robots.ts) it's meant to be indexed.
    { url: `${APP_URL}/find-books`, lastModified: now, changeFrequency: "daily", priority: 0.6 },
  ]
}
