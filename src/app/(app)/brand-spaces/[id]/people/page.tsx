import Link from 'next/link'
import { notFound } from 'next/navigation'
import { db } from '@/lib/db'
import { assertBrandSpaceAccess } from '@/lib/auth'
import { setCanInvite, setMemberRole, removeMember, revokeInvite } from './actions'
import InviteLink from '../InviteLink'
import Menu from '@/components/Menu'

export default async function PeoplePage({ params }: { params: { id: string } }) {
  const access = await assertBrandSpaceAccess(params.id)
  if (!access || access.role !== 'agency') notFound()
  const { brandSpace } = access

  const members = await db.brandSpaceAccess.findMany({ where: { brandSpaceId: params.id }, include: { user: true } }).catch(() => [])
  const invites = await db.brandSpaceInvite
    .findMany({ where: { brandSpaceId: params.id, revokedAt: null }, orderBy: { createdAt: 'desc' } })
    .catch(() => [])

  const when = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

  return (
    <div style={{ maxWidth: 760, margin: '0 auto' }}>
      <Link href={`/brand-spaces/${params.id}`} style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
        ← {brandSpace.name}
      </Link>
      <header style={{ margin: '16px 0 48px' }}>
        <h1 className="topbar-greeting">People &amp; permissions</h1>
        <p className="topbar-sub">Who can open {brandSpace.name}, and who is allowed to invite others.</p>
      </header>

      <section className="dash-section">
        <div className="dash-h"><h2>Invite someone</h2></div>
        <div className="ghost-primary" style={{ maxWidth: 440 }}>
          <InviteLink brandSpaceId={params.id} />
        </div>
      </section>

      <section className="dash-section">
        <div className="dash-h"><h2>Access</h2><span className="dash-count">{members.length + 1} {members.length + 1 === 1 ? 'person' : 'people'}</span></div>
        <div className="person-row">
          <div className="person-main"><div className="person-name">You</div></div>
          <span className="person-role">Owner, full control</span>
        </div>
        {members.length === 0 && <div className="person-row"><span style={{ fontSize: 15, color: 'var(--text-muted)' }}>No one else has access yet.</span></div>}
        {members.map((m) => {
          const isClient = m.role === 'client'
          return (
            <div key={m.id} className="person-row">
              <div className="person-main">
                <div className="person-name">{m.user.name || m.user.email}</div>
                {m.user.name && <div className="person-sub">{m.user.email}</div>}
              </div>
              <span className="person-role">{isClient ? 'Client' : m.canInvite ? 'Team member, can invite' : 'Team member'}</span>
              <Menu label={`Options for ${m.user.name || m.user.email}`} iconOnly align="right">
                {!isClient && (
                  <form action={setCanInvite.bind(null, params.id, m.userId, !m.canInvite)}>
                    <button type="submit">{m.canInvite ? 'Stop allowing invites' : 'Allow inviting others'}</button>
                  </form>
                )}
                <form action={setMemberRole.bind(null, params.id, m.userId, isClient ? 'team_member' : 'client')}>
                  <button type="submit">{isClient ? 'Make team member' : 'Make client'}</button>
                </form>
                <form action={removeMember.bind(null, params.id, m.userId)}>
                  <button type="submit" className="danger">Remove access</button>
                </form>
              </Menu>
            </div>
          )
        })}
      </section>

      <section className="dash-section">
        <div className="dash-h"><h2>Invite links</h2></div>
        {invites.length === 0 && <div className="person-row"><span style={{ fontSize: 15, color: 'var(--text-muted)' }}>No active links. Create one above.</span></div>}
        {invites.map((i) => (
          <div key={i.id} className="person-row">
            <div className="person-main">
              <div className="person-name">{i.role === 'client' ? 'Client link' : 'Team member link'}</div>
              <div className="person-sub">Created {when(i.createdAt)}</div>
            </div>
            <form action={revokeInvite.bind(null, params.id, i.id)}>
              <button type="submit" className="link-btn">Switch off</button>
            </form>
          </div>
        ))}
      </section>

      <section className="dash-section">
        <div className="dash-h"><h2>Who can do what</h2></div>
        <div className="role-list">
          <div><strong>Owner</strong><span>Manages everything, including people, and can always invite.</span></div>
          <div><strong>Team member</strong><span>Creates and edits boards, tasks, campaigns and projects. Cannot invite unless you allow it.</span></div>
          <div><strong>Client</strong><span>Views and approves. Cannot edit, and never sees campaigns or projects.</span></div>
        </div>
      </section>
    </div>
  )
}
