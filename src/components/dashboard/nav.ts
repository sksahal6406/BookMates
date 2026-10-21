import {
  BookOpen,
  Compass,
  HandHeart,
  LayoutDashboard,
  Library,
  Coins,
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
    heading: 'Account',
    items: [
      { href: '/points', label: 'Points & History', icon: Coins },
      { href: '/profile', label: 'Profile', icon: UserRound },
    ],
  },
]
