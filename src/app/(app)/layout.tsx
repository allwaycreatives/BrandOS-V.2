import { UserButton } from '@clerk/nextjs'
import Sidebar from '@/components/Sidebar'
import { getOrCreateCurrentUser } from '@/lib/auth'
import { getUserBrands } from '@/lib/brands'
import { db } from '@/lib/db'
import NotificationBell from '@/components/NotificationBell'
import ThemeToggle from '@/components/ThemeToggle'
import Ambient from '@/components/Ambient'
import CommandPalette from '@/components/CommandPalette'
import QuickCapture from '@/components/QuickCapture'
import { dashSerif } from '@/components/dashboard/dashFont'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, organizationId } = await getOrCreateCurrentUser()
  const brands = await getUserBrands(user.id, organizationId)
  const recent = await db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'desc' }, take: 8 }).catch(() => [])
  const unread = await db.notification.count({ where: { userId: user.id, readAt: null } }).catch(() => 0)

  return (
    <div className={`app-shell ${dashSerif.variable}`}>
      <Ambient brands={brands.map((b) => ({ id: b.id, color: b.color }))} />
      <Sidebar brands={brands} />
      <CommandPalette brands={brands.map((b) => ({ id: b.id, name: b.name, color: b.color, role: b.role, parentId: b.parentId }))} />
      <QuickCapture brands={brands.map((b) => ({ id: b.id, name: b.name, role: b.role }))} />
      <div className="main-area">
        <div className="topbar" style={{ justifyContent: 'flex-end' }}>
          <span style={{ marginRight: 10 }}><ThemeToggle /></span>
          <NotificationBell
            unread={unread}
            items={recent.map((n) => ({ id: n.id, title: n.title, body: n.body, href: n.href, read: !!n.readAt, createdAt: n.createdAt.toISOString() }))}
          />
          <UserButton afterSignOutUrl="/sign-in" />
        </div>
        <div className="page-content">{children}</div>
      </div>
    </div>
  )
}
