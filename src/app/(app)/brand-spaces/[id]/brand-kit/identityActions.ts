'use server'

import { db } from '@/lib/db'
import { assertBrandSpaceAccess } from '@/lib/auth'
import { revalidatePath } from 'next/cache'
import { cleanIdentity, type Identity } from '@/lib/brandIdentity'

// Saves the brand's logos, colours and fonts. Only the owner and team members can change them.
export async function saveIdentity(brandSpaceId: string, identity: Identity): Promise<{ ok: boolean; error?: string }> {
  try {
    const access = await assertBrandSpaceAccess(brandSpaceId)
    if (!access || access.role === 'client') return { ok: false, error: 'You do not have access to change this brand kit.' }
    const data = cleanIdentity(identity)
    const existing = await db.brandKitItem.findFirst({ where: { brandSpaceId, type: 'identity' }, select: { id: true } })
    if (existing) await db.brandKitItem.update({ where: { id: existing.id }, data: { contentJson: data } })
    else await db.brandKitItem.create({ data: { brandSpaceId, type: 'identity', contentJson: data, isSelected: true } })
    revalidatePath(`/brand-spaces/${brandSpaceId}/brand-kit`)
    return { ok: true }
  } catch {
    return { ok: false, error: 'Could not save. Please try again.' }
  }
}
