export type Json = string | number | boolean | null | { [key: string]: Json } | Json[]

export interface UserProfile {
  id: string
  phone: string | null
  name: string | null
  avatar_url: string | null
  bio: string | null
  points_balance: number
  total_lent: number
  total_borrowed: number
  rating_avg: number | null
  rating_count: number
  is_verified: boolean
  latitude: number | null
  longitude: number | null
  created_at: string
  updated_at: string
}

export type BookCondition = 'new' | 'like_new' | 'good' | 'fair'
export type BookStatus = 'available' | 'borrowed' | 'unavailable'
export type AvailabilityType = 'always' | 'days' | 'appointment'

export interface BookAvailability {
  type: AvailabilityType
  days?: string[]
  time_window?: { start: string; end: string }
}

export interface Book {
  id: string
  owner_id: string
  title: string
  author: string
  genre: string[]
  language: string
  condition: BookCondition
  description: string | null
  photos: string[]
  deposit_points: number
  max_borrow_days: number
  availability: BookAvailability
  status: BookStatus
  latitude: number
  longitude: number
  created_at: string
  updated_at: string
  owner?: UserProfile
}

export type TransactionStatus = 'requested' | 'approved' | 'borrowed' | 'returned' | 'cancelled' | 'disputed'

export interface Transaction {
  id: string
  book_id: string
  borrower_id: string
  owner_id: string
  deposit_points: number
  status: TransactionStatus
  requested_at: string
  approved_at: string | null
  borrowed_at: string | null
  due_date: string | null
  returned_at: string | null
  borrower_rating: number | null
  owner_rating: number | null
  borrower_review: string | null
  owner_review: string | null
  dispute_reason: string | null
  book?: Book
  borrower?: UserProfile
  owner?: UserProfile
}

export type PointsReason =
  | 'welcome'
  | 'listing_bonus'
  | 'lending_bonus'
  | 'deposit_hold'
  | 'deposit_refund'
  | 'late_penalty'
  | 'damage_penalty'
  | 'referral'
  | 'completion_bonus'

export interface PointsLedger {
  id: string
  user_id: string
  transaction_id: string | null
  amount: number
  reason: PointsReason
  created_at: string
}

export interface Review {
  id: string
  transaction_id: string
  from_user_id: string
  to_user_id: string
  rating: number
  comment: string | null
  created_at: string
}

export interface BookWithDistance extends Book {
  distance_km: number
}

export interface NearbyBooksParams {
  latitude: number
  longitude: number
  radius_meters?: number
  genre?: string
  language?: string
  condition?: BookCondition
  max_deposit?: number
  min_deposit?: number
  limit?: number
  offset?: number
}