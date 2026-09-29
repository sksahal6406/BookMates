# ShelfShare - Product Requirements Document (PRD)

## 1. Executive Summary

**Product Name:** ShelfShare  
**Tagline:** Share stories, not shelves  
**MVP Scope:** Peer-to-peer book borrowing platform for Ahmedabad (3km radius)  
**Platform:** Web (React/Next.js) — Mobile app post-MVP  
**Timeline:** 8-10 weeks to MVP

---

## 2. Problem Statement

Readers in Ahmedabad want access to more books without buying new ones. Physical libraries are limited, buying is expensive, and existing sharing platforms don't exist locally. ShelfShare connects book owners with nearby borrowers through a trust-based, points-driven system.

---

## 3. Target Users

| Primary | Secondary |
|---------|-----------|
| Avid readers (age 18-35) | College students |
| Book owners with personal libraries | Working professionals |
| Budget-conscious readers | Book clubs/communities |

**Geography:** Ahmedabad city (SG Highway, Satellite, Vastrapur, Navrangpura, Prahladnagar, Bodakdev, Thaltej, Gota, Chandkheda, Nikol, Naroda, Maninagar, Isanpur, Vatva, Narol)

---

## 4. Core Value Proposition

- **For Borrowers:** Access books at 0 cost (just refundable deposit points)
- **For Owners:** Monetize idle books via points, build reputation
- **For Community:** Local literary network, sustainable reading

---

## 5. MVP Features

### 5.1 Discovery & Search
- **Map-based home screen** showing available books within 3km radius
- **Filters:** Genre, language, condition, deposit range, distance
- **List view** alternative with distance badges
- **Search:** By title, author, ISBN, keyword

### 5.2 Book Listing (Owner Side)
- Add book: Title, author, genre, language, condition (New/Like New/Good/Fair), photos (max 5)
- Set **refundable deposit points** (e.g., 100-2000 points)
- Set availability: Always / Specific days / By appointment
- Edit/remove listing anytime

### 5.3 Borrowing Flow
```
1. Borrower taps book → Views details (condition, deposit, owner rating, distance)
2. Borrower clicks "Request to Borrow" → Enters preferred pickup time/note
3. Owner receives notification → Approves/Declines with optional message
4. On approval: Both get QR code + pickup location + time window
5. Meetup: Both scan QR codes → Status changes to "Borrowed"
6. Reading period: Default 14 days (owner can set 7-30 days)
7. Return: Borrower initiates return → Owner confirms → Deposit points refunded
```

### 5.4 Points System (No Real Money)

| Action | Points Impact |
|--------|---------------|
| New user signup | +500 welcome points |
| List a book (first 5) | +100 each |
| Book borrowed from you | +50 lending points |
| Book returned safely | +50 completion bonus |
| Successful borrow & return | 0 net (deposit held → refunded) |
| Late return (per day) | -20 penalty points |
| Damage reported (owner) | -deposit points from borrower |
| Referral (both users) | +200 each |

**Point Rules:**
- Minimum 100 points to borrow
- Deposit points held during borrow (not deducted)
- Points non-transferable, non-purchasable (MVP)
- Negative balance blocks borrowing

### 5.5 Trust & Safety
- **Phone OTP verification** (mandatory)
- **Profile:** Name, photo, bio, joined date, ratings given/received
- **Ratings:** 5-star + optional review after each transaction
- **Verified badge:** After 3 successful transactions + phone verified
- **Report/Block:** For no-shows, damage disputes, inappropriate behavior

### 5.6 Notifications
- Push: Borrow request, approval, return reminder (1 day before), return confirmation
- In-app: All activity feed

---

## 6. Non-Functional Requirements

| Requirement | Target |
|-------------|--------|
| App launch time | < 3s |
| Map load (3km radius) | < 2s |
| Offline support | View cached listings |
| Data privacy | No personal data shared without consent |
| Scalability | 10k users, 50k books (post-MVP) |

---

## 7. Technical Architecture

### 7.1 Stack
- **Frontend:** Next.js 14 (React, TypeScript, Tailwind CSS)
- **Backend:** Supabase (PostgreSQL + Auth + Realtime + Storage + PostGIS)
- **Maps:** Mapbox GL JS / Google Maps JS API
- **Location:** Browser Geolocation API + Mapbox Geocoding
- **State:** React Query (TanStack Query) + Zustand
- **Auth:** Supabase Auth (Phone OTP, Email/Password, OAuth)
- **CI/CD:** GitHub Actions → Vercel

### 7.2 Data Models

```sql
-- Users
users (
  id uuid PK,
  phone text UNIQUE,
  name text,
  avatar_url text,
  bio text,
  points_balance int DEFAULT 500,
  total_lent int DEFAULT 0,
  total_borrowed int DEFAULT 0,
  rating_avg decimal(2,1) DEFAULT 0,
  rating_count int DEFAULT 0,
  is_verified boolean DEFAULT false,
  created_at timestamp,
  last_location point -- PostGIS
)

-- Books
books (
  id uuid PK,
  owner_id uuid FK → users.id,
  title text,
  author text,
  genre text[],
  language text,
  condition text, -- 'new' | 'like_new' | 'good' | 'fair'
  description text,
  photos text[], -- Supabase storage URLs
  deposit_points int,
  max_borrow_days int DEFAULT 14,
  availability jsonb, -- {type: 'always'|'days'|'appointment', days: [], time_window: {}}
  status text DEFAULT 'available', -- 'available' | 'borrowed' | 'unavailable'
  latitude double precision,
  longitude double precision,
  created_at timestamp,
  updated_at timestamp
)

-- Transactions
transactions (
  id uuid PK,
  book_id uuid FK → books.id,
  borrower_id uuid FK → users.id,
  owner_id uuid FK → users.id,
  deposit_points int,
  status text, -- 'requested' | 'approved' | 'borrowed' | 'returned' | 'cancelled' | 'disputed'
  requested_at timestamp,
  approved_at timestamp,
  borrowed_at timestamp,
  due_date timestamp,
  returned_at timestamp,
  borrower_rating int, -- 1-5
  owner_rating int, -- 1-5
  borrower_review text,
  owner_review text,
  dispute_reason text
)

-- Points Ledger
points_ledger (
  id uuid PK,
  user_id uuid FK → users.id,
  transaction_id uuid FK → transactions.id,
  amount int, -- positive or negative
  reason text, -- 'welcome' | 'listing_bonus' | 'lending_bonus' | 'deposit_hold' | 'deposit_refund' | 'late_penalty' | 'damage_penalty' | 'referral'
  created_at timestamp
)
```

### 7.3 Key Queries
- **Nearby books:** `ST_DWithin(location, user_location, 3000)` with PostGIS
- **User points balance:** Sum from `points_ledger`
- **Active borrows:** `transactions` where status = 'borrowed'

---

## 8. User Flows

### 8.1 Onboarding
```
Welcome → Phone OTP → Name + Avatar → Interest tags (genres) → Map permission → Home
```

### 8.2 Borrow a Book
```
Home (map) → Tap pin → Book detail → Request borrow → Pick time → Wait approval → Meetup (QR scan) → Read → Initiate return → Meetup (QR scan) → Rate & review
```

### 8.3 List a Book
```
Profile → "Add Book" → Fill details + photos → Set deposit + availability → Publish → Manage requests
```

---

## 9. UI/UX Guidelines

- **Color palette:** Warm paper tones (cream, amber, sage) + trust blue
- **Typography:** Inter / Noto Sans (Gujarati support)
- **Map pins:** Color by genre, size by deposit
- **Empty states:** Illustrations + action CTAs
- **Accessibility:** Large tap targets, screen reader labels, Gujarati RTL support

---

## 10. Success Metrics (MVP)

| Metric | Target (Month 3) |
|--------|------------------|
| Registered users | 1,000 |
| Active listings | 500 |
| Completed transactions | 200 |
| Avg. rating | ≥ 4.2 |
| 7-day retention | ≥ 35% |
| Points circulation | Healthy (not hoarded) |

---

## 11. Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| No-shows / ghosting | High | High | QR confirmation, ratings, penalties |
| Book damage disputes | Medium | High | Photo evidence at handoff, mediation flow |
| Fake listings | Low | Medium | Phone verification, reporting |
| Points inflation | Medium | Medium | Cap welcome bonus, sink via penalties |
| Location privacy | Low | High | Fuzzy location (100m), opt-out |

---

## 12. Future Enhancements (Post-MVP)

- Real payments (Razorpay) for deposit hold
- Delivery partner integration (Dunzo/Swiggy Genie)
- Library/institution partnerships
- Book wishlists & notifications
- Reading challenges & streaks
- Gujarati/Hindi language support
- Web version for desktop
- Corporate/book club groups

---

## 13. Development Phases

| Phase | Duration | Deliverable |
|-------|----------|-------------|
| 1. Setup & Auth | Week 1-2 | Flutter project, Supabase, phone auth, onboarding |
| 2. Map & Listings | Week 3-4 | Map view, book CRUD, geolocation, search |
| 3. Borrow Flow | Week 5-6 | Request → Approve → QR handoff → Return |
| 4. Points & Trust | Week 7 | Points ledger, ratings, profiles, notifications |
| 5. Polish & Launch | Week 8-10 | Bug fixes, TestFlight/Play Console, soft launch |

---

## 14. Open Questions

1. **Starter points:** 500 enough? Allow borrowing 2-3 books simultaneously?
2. **Max borrow duration:** Owner sets (7-30 days) or platform standard (14)?
3. **Simultaneous borrows:** Limit per user? (e.g., max 3 active)
4. **Dispute resolution:** Automated (photo evidence) or manual review?
5. **Admin panel:** Need for MVP or post-launch?

---

*Document version: 1.0*  
*Created: 2026-09-29*  
*Status: Draft for review*