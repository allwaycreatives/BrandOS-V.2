import { getAgenda } from '@/lib/agenda'
import { addDays, todayKey } from '@/lib/plan'
import TodayView from '@/components/dashboard/TodayView'

type Brand = { id: string; name: string; color: string }

// Home: which brand do we work on today, and for what? Shoots and posts going out, today and tomorrow, across every brand.
export default async function TodayPanel({ brands }: { brands: Brand[] }) {
  const today = todayKey()
  const tomorrow = addDays(today, 1)
  const { posts, shoots } = await getAgenda(brands.map((b) => b.id), today, addDays(today, 2))
  return <TodayView brands={brands} shoots={shoots} posts={posts} today={today} tomorrow={tomorrow} />
}
