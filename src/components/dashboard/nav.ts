import {
  BookOpen,
  Compass,
  Feather,
  HandHeart,
  LayoutDashboard,
  Library,
  Coins,
  PenSquare,
  ShieldCheck,
  UserRound,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  href: string
  label: string
  icon: LucideIcon
}

export interface NavGroup {
  heading?: string
  items: NavItem[]
}

export const NAV_GROUPS: NavGroup[] = [
  {
    items: [{ href: '/shelf', label: 'My Shelf', icon: LayoutDashboard }],
  },
  {
    heading: 'Borrow',
    items: [
      { href: '/discover', label: 'Discover Books', icon: Compass },
      { href: '/borrowing', label: 'My Borrowings', icon: BookOpen },
    ],
  },
  {
    heading: 'Lend',
    items: [
      { href: '/my-books', label: 'My Books', icon: Library },
      { href: '/lending', label: 'Lending Requests', icon: HandHeart },
    ],
  },
  {
    heading: 'Authors',
    items: [
      // /browse-authors is the in-shell view; /authors is the public marketing directory.
      { href: '/browse-authors', label: 'Browse Authors', icon: Feather },
      { href: '/author', label: 'Author Profile', icon: PenSquare },
    ],
  },
  {
    heading: 'Account',
    items: [
      { href: '/points', label: 'Points & History', icon: Coins },
      { href: '/profile', label: 'Profile', icon: UserRound },
    ],
  },
]

/** Admin-only nav group, appended when the signed-in user's isAdmin is true.
 * Cosmetic only — the real gate is requireAdmin() server-side on every
 * /api/admin/* route (see src/lib/auth/admin.ts). */
export const ADMIN_NAV_GROUP: NavGroup = {
  heading: 'Admin',
  items: [
    { href: '/admin/authors', label: 'Authors', icon: ShieldCheck },
    { href: '/admin/messages', label: 'Contact Messages', icon: ShieldCheck },
  ],
}
