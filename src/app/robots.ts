import type { MetadataRoute } from "next"

// Mirrors src/proxy.ts's gate exactly, so this file never needs to be kept
// in sync by hand across the gated (main) and open (product) deployments.
const WAITLIST_ONLY_MODE = process.env.WAITLIST_ONLY_MODE !== "false"
const APP_URL = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/+$/, "")

export default function robots(): MetadataRoute.Robots {
  if (WAITLIST_ONLY_MODE) {
    // Everything except "/" redirects home while gated (proxy.ts), so there's
    // no other page worth a crawler's time or likely to avoid being flagged
    // as a redirect chain. "/$" anchors to the exact root only.
    return {
      rules: { userAgent: "*", allow: "/$", disallow: "/" },
      sitemap: `${APP_URL}/sitemap.xml`,
    }
  }

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/auth/",
        "/shelf",
        "/discover",
        "/my-books",
        "/borrowing",
        "/lending",
        "/points",
        "/profile",
        // Author's own dashboard and the admin console — session-scoped, like
        // the rest of the app shell above. The public directory/profile pages
        // at /authors are deliberately NOT listed here — they're meant to be
        // indexed (see sitemap.ts).
        "/author",
        "/admin",
        // Legacy static mock page, not the real catalog — never indexable.
        "/books",
      ],
    },
    sitemap: `${APP_URL}/sitemap.xml`,
  }
}
