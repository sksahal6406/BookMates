// Filter/vocabulary lists for the Ahmedabad Authors directory. Deliberately
// separate from src/lib/discover/options.ts — those genres describe
// borrowable books, not authorship (no "Textbook" or "Self-help" here, but
// room for things like poetry/essays that don't fit a lending catalog).

export const GENRE_OPTIONS = [
  'Literary fiction',
  'Poetry',
  'Short stories',
  'Essays & non-fiction',
  'Biography & memoir',
  'History',
  'Children & young adult',
  'Mystery & thriller',
  'Romance',
  'Science fiction & fantasy',
  'Journalism',
  'Others',
] as const

export const LANGUAGE_OPTIONS = ['English', 'Hindi', 'Gujarati', 'Marathi'] as const

export const WORK_TYPE_OPTIONS = ['book', 'article', 'poem', 'story', 'other'] as const

export const WORK_TYPE_LABELS: Record<(typeof WORK_TYPE_OPTIONS)[number], string> = {
  book: 'Book',
  article: 'Article',
  poem: 'Poem',
  story: 'Story',
  other: 'Other',
}
