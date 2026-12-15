// The pages a person can jump to. These follow the same rules as the sidebar:
// a client only sees what a client can open, and only owners see People.
export type NavBrand = { id: string; name: string; color: string; role?: string; parentId?: string | null }
export type NavItem = { label: string; href: string; icon: string }

export const WORKSPACE_PAGES: NavItem[] = [
  { label: 'Home', href: '/dashboard', icon: 'home' },
  { label: 'My tasks', href: '/tasks', icon: 'tasks' },
  { label: 'All calendars', href: '/calendar', icon: 'calendar' },
  { label: 'Projects', href: '/projects', icon: 'projects' },
  { label: 'Campaigns', href: '/campaigns', icon: 'campaigns' },
  { label: 'Ideas', href: '/ideas', icon: 'ideas' },
  { label: 'Templates', href: '/templates', icon: 'templates' },
]

const CLIENT_HIDDEN = ['Strategy', 'Projects', 'Campaigns', 'Ideas', 'Reviews', 'Galleries', 'People', 'Family']

export function brandSections(brand: NavBrand, all: NavBrand[]): NavItem[] {
  const id = brand.id
  const hasFamily = all.some((b) => b.parentId === id) || !!brand.parentId
  const items: NavItem[] = [
    { label: 'Overview', href: `/brand-spaces/${id}`, icon: 'overview' },
    { label: 'Discovery', href: `/brand-spaces/${id}/discovery`, icon: 'discovery' },
    { label: 'Strategy', href: `/brand-spaces/${id}/strategy`, icon: 'strategy' },
    { label: 'Brand Kit', href: `/brand-spaces/${id}/brand-kit`, icon: 'brandkit' },
    { label: 'Projects', href: `/brand-spaces/${id}/projects`, icon: 'projects' },
    { label: 'Campaigns', href: `/brand-spaces/${id}/campaigns`, icon: 'campaigns' },
    { label: 'Ideas', href: `/brand-spaces/${id}/ideas`, icon: 'ideas' },
    { label: 'Reviews', href: `/brand-spaces/${id}/reviews`, icon: 'reviews' },
    { label: 'Galleries', href: `/brand-spaces/${id}/galleries`, icon: 'galleries' },
    { label: 'Calendar', href: `/brand-spaces/${id}/calendar`, icon: 'calendar' },
    { label: 'Boards', href: `/brand-spaces/${id}/boards`, icon: 'boards' },
    { label: 'Tasks', href: `/brand-spaces/${id}/tasks`, icon: 'tasks' },
    { label: 'People', href: `/brand-spaces/${id}/people`, icon: 'people' },
    ...(hasFamily ? [{ label: 'Family', href: `/brand-spaces/${id}/family`, icon: 'family' }] : []),
  ]
  return items.filter((i) => {
    if (brand.role === 'client') return !CLIENT_HIDDEN.includes(i.label)
    if (i.label === 'People') return brand.role === 'owner'
    return true
  })
}
