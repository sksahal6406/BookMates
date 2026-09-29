import { createClient } from '@/lib/supabase/client'
import type {
  Book,
  BookWithDistance,
  NearbyBooksParams,
  Transaction,
  UserProfile,
  PointsLedger,
} from '@/lib/supabase/database.types'

const supabase = createClient()

export async function getNearbyBooks(params: NearbyBooksParams): Promise<BookWithDistance[]> {
  const {
    latitude,
    longitude,
    radius_meters = 3000,
    genre,
    language,
    condition,
    max_deposit,
    min_deposit,
    limit = 20,
    offset = 0,
  } = params

  let query = supabase
    .from('books')
    .select(`
      *,
      owner:user_profiles(*)
    `)
    .eq('status', 'available')
    .gte('deposit_points', min_deposit ?? 0)

  if (max_deposit) {
    query = query.lte('deposit_points', max_deposit)
  }
  if (genre) {
    query = query.contains('genre', [genre])
  }
  if (language) {
    query = query.eq('language', language)
  }
  if (condition) {
    query = query.eq('condition', condition)
  }

  const { data, error } = await query
    .range(offset, offset + limit - 1)
    .order('created_at', { ascending: false })

  if (error) throw error

  const booksWithDistance = (data as Book[]).map(book => ({
    ...book,
    distance_km: calculateDistance(latitude, longitude, book.latitude, book.longitude),
  }))

  return booksWithDistance.filter(b => b.distance_km * 1000 <= radius_meters)
}

function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

export async function getBookById(id: string): Promise<Book | null> {
  const { data, error } = await supabase
    .from('books')
    .select(`
      *,
      owner:user_profiles(*)
    `)
    .eq('id', id)
    .single()

  if (error) return null
  return data as Book
}

export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  const { data, error } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', userId)
    .single()

  if (error) return null
  return data as UserProfile
}

export async function getCurrentUserProfile(): Promise<UserProfile | null> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  return getUserProfile(user.id)
}

export async function createBook(book: Omit<Book, 'id' | 'created_at' | 'updated_at' | 'owner'>): Promise<Book> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { data, error } = await supabase
    .from('books')
    .insert({ ...book, owner_id: user.id })
    .select()
    .single()

  if (error) throw error
  return data as Book
}

export async function updateBook(id: string, updates: Partial<Book>): Promise<Book> {
  const { data, error } = await supabase
    .from('books')
    .update(updates)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data as Book
}

export async function deleteBook(id: string): Promise<void> {
  const { error } = await supabase.from('books').delete().eq('id', id)
  if (error) throw error
}

export async function getUserBooks(userId: string): Promise<Book[]> {
  const { data, error } = await supabase
    .from('books')
    .select('*')
    .eq('owner_id', userId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data as Book[]
}

export async function requestBorrow(bookId: string, message?: string): Promise<Transaction> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { data: book } = await supabase.from('books').select('deposit_points, owner_id').eq('id', bookId).single()
  if (!book) throw new Error('Book not found')

  const { data: profile } = await supabase.from('user_profiles').select('points_balance').eq('id', user.id).single()
  if (!profile || profile.points_balance < book.deposit_points) {
    throw new Error('Insufficient points for deposit')
  }

  const { data, error } = await supabase
    .from('transactions')
    .insert({
      book_id: bookId,
      borrower_id: user.id,
      owner_id: book.owner_id,
      deposit_points: book.deposit_points,
      status: 'requested',
      due_date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
    })
    .select()
    .single()

  if (error) throw error
  return data as Transaction
}

export async function approveBorrow(transactionId: string): Promise<Transaction> {
  const { data, error } = await supabase
    .from('transactions')
    .update({ status: 'approved', approved_at: new Date().toISOString() })
    .eq('id', transactionId)
    .select()
    .single()

  if (error) throw error
  return data as Transaction
}

export async function confirmHandoff(transactionId: string): Promise<Transaction> {
  const { data, error } = await supabase
    .from('transactions')
    .update({ status: 'borrowed', borrowed_at: new Date().toISOString() })
    .eq('id', transactionId)
    .select()
    .single()

  if (error) throw error
  return data as Transaction
}

export async function initiateReturn(transactionId: string): Promise<Transaction> {
  const { data, error } = await supabase
    .from('transactions')
    .update({ status: 'returned', returned_at: new Date().toISOString() })
    .eq('id', transactionId)
    .select()
    .single()

  if (error) throw error
  return data as Transaction
}

export async function getUserTransactions(userId: string, asBorrower = true): Promise<Transaction[]> {
  const { data, error } = await supabase
    .from('transactions')
    .select(`
      *,
      book:books(*),
      borrower:user_profiles!transactions_borrower_id_fkey(*),
      owner:user_profiles!transactions_owner_id_fkey(*)
    `)
    .eq(asBorrower ? 'borrower_id' : 'owner_id', userId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data as Transaction[]
}

export async function getPointsLedger(userId: string): Promise<PointsLedger[]> {
  const { data, error } = await supabase
    .from('points_ledger')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data as PointsLedger[]
}

export async function submitReview(
  transactionId: string,
  rating: number,
  comment: string | null
): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { data: txn } = await supabase
    .from('transactions')
    .select('borrower_id, owner_id')
    .eq('id', transactionId)
    .single()

  if (!txn) throw new Error('Transaction not found')

  const isBorrower = txn.borrower_id === user.id
  const toUserId = isBorrower ? txn.owner_id : txn.borrower_id

  const { error } = await supabase.from('reviews').insert({
    transaction_id: transactionId,
    from_user_id: user.id,
    to_user_id: toUserId,
    rating,
    comment,
  })

  if (error) throw error

  const updateField = isBorrower ? 'borrower_rating' : 'owner_rating'
  const reviewField = isBorrower ? 'borrower_review' : 'owner_review'

  await supabase
    .from('transactions')
    .update({ [updateField]: rating, [reviewField]: comment })
    .eq('id', transactionId)
}

export async function uploadBookPhotos(files: File[]): Promise<string[]> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const urls: string[] = []
  for (const file of files) {
    const path = `${user.id}/${Date.now()}-${file.name}`
    const { data, error } = await supabase.storage.from('book-photos').upload(path, file)
    if (error) throw error
    const { data: { publicUrl } } = supabase.storage.from('book-photos').getPublicUrl(data.path)
    urls.push(publicUrl)
  }
  return urls
}