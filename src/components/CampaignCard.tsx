import BrandDot from '@/components/BrandDot'
import Link from 'next/link'
import { STATUS_LABEL } from '@/app/(app)/brand-spaces/[id]/campaigns/constants'

export default function CampaignCard({
  campaign,
  brand,
  progress,
  showStage = true,
}: {
  campaign: { id: string; brandSpaceId: string; name: string; status: string; goal: string | null }
  brand: { name: string; color: string }
  progress: { total: number; published: number }
  showStage?: boolean
}) {
  const pct = progress.total ? Math.round((progress.published / progress.total) * 100) : 0
  return (
    <Link href={`/brand-spaces/${campaign.brandSpaceId}/campaigns/${campaign.id}`} className="proj-card">
      <span className="proj-top">
        <BrandDot size={8} color={brand.color} />
        <span className="grow">{brand.name}</span>
        {showStage && <span>{STATUS_LABEL[campaign.status] ?? campaign.status}</span>}
      </span>
      <span className="proj-name">{campaign.name}</span>
      {campaign.goal && <span className="proj-desc">{campaign.goal}</span>}
      <span className="proj-bar"><i style={{ width: `${pct}%` }} /></span>
      <span className="proj-meta">
        <span>{progress.total === 0 ? 'No content yet' : `${progress.published} of ${progress.total} published`}</span>
      </span>
    </Link>
  )
}
