export default function BooksPage() {
  return (
    <div className="min-h-screen bg-neutral-50">
      <header className="border-b border-neutral-200 bg-white sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <a href="/" className="flex items-center gap-2 text-xl font-bold text-primary">
              <svg className="h-8 w-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
              </svg>
              ShelfShare
            </a>
            <nav className="flex items-center gap-4">
              <a href="/books" className="text-sm font-medium text-primary">Browse Books</a>
              <a href="/auth/login" className="text-sm font-medium text-neutral-700 hover:text-primary">Sign In</a>
              <a href="/auth/signup" className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-accent">Get Started</a>
            </nav>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          <aside className="w-full lg:w-64 flex-shrink-0">
            <div className="bg-white rounded-xl border border-neutral-200 p-6 sticky top-24">
              <h2 className="text-lg font-semibold text-neutral-900 mb-4">Filters</h2>
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">Genre</label>
                  <select className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary">
                    <option value="">All Genres</option>
                    <option value="fiction">Fiction</option>
                    <option value="non-fiction">Non-Fiction</option>
                    <option value="mystery">Mystery</option>
                    <option value="romance">Romance</option>
                    <option value="sci-fi">Sci-Fi</option>
                    <option value="biography">Biography</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">Language</label>
                  <select className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary">
                    <option value="">All Languages</option>
                    <option value="english">English</option>
                    <option value="gujarati">Gujarati</option>
                    <option value="hindi">Hindi</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">Condition</label>
                  <select className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary">
                    <option value="">All Conditions</option>
                    <option value="new">New</option>
                    <option value="like_new">Like New</option>
                    <option value="good">Good</option>
                    <option value="fair">Fair</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">Max Deposit: 5000 pts</label>
                  <input type="range" min="0" max="5000" step="100" value="5000" className="w-full" />
                </div>
              </div>
            </div>
          </aside>

          <div className="flex-1">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-2xl font-bold text-neutral-900">Books Near You</h1>
                <p className="text-neutral-600">Showing books within 3km of Ahmedabad</p>
              </div>
              <a href="/books/new" className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-accent transition-colors">
                + List a Book
              </a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <article key={i} className="bg-white rounded-xl border border-neutral-200 overflow-hidden hover:shadow-lg transition-shadow">
                  <div className="aspect-[4/3] bg-neutral-100 relative">
                    <div className="absolute top-2 left-2 rounded-full bg-primary/90 text-primary-foreground text-xs font-medium px-2 py-0.5">Fiction</div>
                    <div className="absolute top-2 right-2 rounded-full bg-white/90 text-neutral-900 text-xs font-medium px-2 py-0.5">2.3 km</div>
                  </div>
                  <div className="p-4">
                    <h3 className="font-semibold text-neutral-900 line-clamp-1">The Alchemist</h3>
                    <p className="text-sm text-neutral-500">Paulo Coelho</p>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-lg font-bold text-primary">200 pts</span>
                      <span className="text-sm text-neutral-500">Like New</span>
                    </div>
                    <div className="mt-3 flex items-center gap-2 text-sm text-neutral-500">
                      <span className="flex items-center gap-1">★ 4.8</span>
                      <span>•</span>
                      <span>By Priya S.</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <div className="mt-8 flex justify-center gap-2">
              <button className="rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50">Previous</button>
              <button className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">1</button>
              <button className="rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50">2</button>
              <button className="rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50">3</button>
              <button className="rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50">Next</button>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}