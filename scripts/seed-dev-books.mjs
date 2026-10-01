// Dev-only seed: a handful of owners and books scattered around a centre
// point, at distances that straddle the 3/5/10km radius options so the
// Discover filters are actually testable.
//
//   env $(grep -E '^(DATABASE_URL)=' .env.local | tr -d "\"'") \
//     node scripts/seed-dev-books.mjs
//
// Optional: SEED_LAT / SEED_LNG to centre it somewhere other than Ahmedabad.
// Re-running replaces the books it created previously (owners are matched by
// their @seed.shelfshare.local emails), so it is safe to run repeatedly.

import pg from 'pg'
import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'

if (process.env.NODE_ENV === 'production') {
  console.error('Refusing to seed: NODE_ENV is production.')
  process.exit(1)
}

const connectionString = process.env.DATABASE_URL
if (!connectionString) {
  console.error('DATABASE_URL is not set.')
  process.exit(1)
}

const SEED_EMAIL_DOMAIN = 'seed.shelfshare.local'
const CENTER = {
  latitude: Number(process.env.SEED_LAT ?? 23.0225),
  longitude: Number(process.env.SEED_LNG ?? 72.5714),
}

/** Offsets a point by `km` along `bearingDeg` (0 = north, 90 = east). */
function offset(center, km, bearingDeg) {
  const rad = (bearingDeg * Math.PI) / 180
  const latDelta = (km / 111.32) * Math.cos(rad)
  const lngDelta =
    (km / 111.32) * Math.sin(rad) / Math.max(Math.cos((center.latitude * Math.PI) / 180), 0.01)
  return {
    latitude: center.latitude + latDelta,
    longitude: center.longitude + lngDelta,
  }
}

const OWNERS = [
  { name: 'Meera Shah', areaLabel: 'Navrangpura', isVerified: true, ratingAvg: 4.8, ratingCount: 12 },
  { name: 'Rohan Desai', areaLabel: 'Vastrapur', isVerified: true, ratingAvg: 4.5, ratingCount: 7 },
  { name: 'Aisha Khan', areaLabel: 'Bodakdev', isVerified: false, ratingAvg: null, ratingCount: 0 },
  { name: 'Kabir Joshi', areaLabel: 'Maninagar', isVerified: false, ratingAvg: 4.0, ratingCount: 2 },
]

// [title, author, genres, language, condition, depositPoints, km, bearing]
const BOOKS = [
  ['The God of Small Things', 'Arundhati Roy', ['Fiction'], 'English', 'good', 300, 0.4, 20],
  ['Sapiens', 'Yuval Noah Harari', ['Non-fiction', 'History'], 'English', 'like_new', 500, 0.9, 140],
  ['Gunaho Ka Devta', 'Dharamvir Bharati', ['Fiction'], 'Hindi', 'fair', 150, 1.4, 260],
  ['Saraswatichandra', 'Govardhanram Tripathi', ['Fiction'], 'Gujarati', 'good', 250, 1.8, 310],
  ['Project Hail Mary', 'Andy Weir', ['Science fiction & Fantasy'], 'English', 'new', 650, 2.2, 75],
  ['The Namesake', 'Jhumpa Lahiri', ['Fiction'], 'English', 'good', 280, 2.6, 190],
  ['Thinking, Fast and Slow', 'Daniel Kahneman', ['Non-fiction', 'Business'], 'English', 'good', 450, 2.9, 350],
  ['Gone Girl', 'Gillian Flynn', ['Mystery & Thriller'], 'English', 'like_new', 320, 3.6, 110],
  ['Wings of Fire', 'A. P. J. Abdul Kalam', ['Biography & Memoir'], 'English', 'fair', 180, 4.2, 230],
  ['Atomic Habits', 'James Clear', ['Self-help'], 'English', 'like_new', 400, 4.8, 15],
  ['Malgudi Days', 'R. K. Narayan', ['Fiction', 'Children'], 'English', 'good', 200, 6.5, 170],
  ['The White Tiger', 'Aravind Adiga', ['Fiction'], 'English', 'good', 260, 7.8, 290],
  ['Train to Pakistan', 'Khushwant Singh', ['Fiction', 'History'], 'English', 'fair', 170, 9.2, 60],
  ['Dune', 'Frank Herbert', ['Science fiction & Fantasy'], 'English', 'good', 550, 12.5, 200],
]

const pool = new pg.Pool({ connectionString, max: 4 })
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) })

try {
  const ownerIds = []

  for (const [index, owner] of OWNERS.entries()) {
    const email = `seed-owner-${index + 1}@${SEED_EMAIL_DOMAIN}`
    const where = { email }
    const data = {
      email,
      name: owner.name,
      areaLabel: `${owner.areaLabel}, Ahmedabad`,
      isVerified: owner.isVerified,
      ratingAvg: owner.ratingAvg,
      ratingCount: owner.ratingCount,
      emailVerified: true,
      pointsBalance: 500,
    }

    const profile = await prisma.userProfile.upsert({ where, update: data, create: data })
    ownerIds.push(profile.id)
  }

  // Clear books from a previous run so distances don't accumulate duplicates.
  const removed = await prisma.book.deleteMany({ where: { ownerId: { in: ownerIds } } })

  let created = 0
  for (const [index, entry] of BOOKS.entries()) {
    const [title, author, genre, language, condition, depositPoints, km, bearing] = entry
    const point = offset(CENTER, km, bearing)
    const ownerIndex = index % ownerIds.length

    await prisma.book.create({
      data: {
        ownerId: ownerIds[ownerIndex],
        title,
        author,
        genre,
        language,
        condition,
        depositPoints,
        maxBorrowDays: 14,
        availability: { type: 'always' },
        status: 'available',
        photos: [],
        areaLabel: `${OWNERS[ownerIndex].areaLabel}, Ahmedabad`,
        latitude: point.latitude,
        longitude: point.longitude,
      },
    })
    created += 1
  }

  console.log(
    `Seeded ${created} books across ${ownerIds.length} owners around ` +
      `${CENTER.latitude.toFixed(4)}, ${CENTER.longitude.toFixed(4)} ` +
      `(removed ${removed.count} from a previous run).`
  )
} catch (error) {
  console.error('Seed failed:', error)
  process.exitCode = 1
} finally {
  await prisma.$disconnect()
  await pool.end()
}
