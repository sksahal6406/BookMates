import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { UserProfile, Book, Transaction } from '@/lib/supabase/database.types'

interface AppState {
  user: UserProfile | null
  setUser: (user: UserProfile | null) => void
  clearUser: () => void

  selectedBook: Book | null
  setSelectedBook: (book: Book | null) => void

  activeTransaction: Transaction | null
  setActiveTransaction: (txn: Transaction | null) => void

  mapCenter: [number, number] | null
  setMapCenter: (center: [number, number] | null) => void

  searchFilters: {
    genre: string
    language: string
    condition: string
    maxDeposit: number
    radius: number
  }
  setSearchFilters: (filters: Partial<AppState['searchFilters']>) => void
  resetSearchFilters: () => void
}

const defaultFilters = {
  genre: '',
  language: '',
  condition: '',
  maxDeposit: 5000,
  radius: 3,
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      user: null,
      setUser: (user) => set({ user }),
      clearUser: () => set({ user: null }),

      selectedBook: null,
      setSelectedBook: (book) => set({ selectedBook: book }),

      activeTransaction: null,
      setActiveTransaction: (txn) => set({ activeTransaction: txn }),

      mapCenter: null,
      setMapCenter: (center) => set({ mapCenter: center }),

      searchFilters: defaultFilters,
      setSearchFilters: (filters) => set((state) => ({ searchFilters: { ...state.searchFilters, ...filters } })),
      resetSearchFilters: () => set({ searchFilters: defaultFilters }),
    }),
    {
      name: 'bookshare-storage',
      partialize: (state) => ({
        searchFilters: state.searchFilters,
        mapCenter: state.mapCenter,
      }),
    }
  )
)