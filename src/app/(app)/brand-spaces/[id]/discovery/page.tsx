import { db } from '@/lib/db'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { assertBrandSpaceAccess } from '@/lib/auth'
import { discoveryQuestions as defaultQuestions } from '@/lib/discoveryQuestions'
import { dashSerif } from '@/components/dashboard/dashFont'
import { brandColor } from '@/lib/brandColor'
import { CopyAllButton, CopyIconButton } from '@/components/CopyButton'

type QuestionLike = { id: string; prompt: string; section?: string }
type RoundItem = { id: string; section?: string; prompt: string; value: string | string[]; text: string }
type Round = { id: string; round: number; name: string; date: string; items: RoundItem[]; body: string }

const when = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

export default async function DiscoverySummaryPage({ params }: { params: { id: string } }) {
  const access = await assertBrandSpaceAccess(params.id)
  if (!access) notFound()
  const { brandSpace } = access

  // Every round of discovery, newest first. A later custom questionnaire never hides the earlier answers.
  const responses = await db.discoveryResponse
    .findMany({
      where: { brandSpaceId: params.id },
      orderBy: { submittedAt: 'desc' },
      include: { templateVersion: { include: { template: { select: { name: true } } } } },
    })
    .catch(() => [])

  const asText = (v: string | string[]) => (Array.isArray(v) ? v.join(', ') : v)

  // Work out every round once, so the page and the copy buttons always agree.
  const rounds: Round[] = responses.map((response, index): Round => {
    const answers = (response.answersJson as Record<string, string | string[]>) || {}
    // Use the actual question set that produced this response, so labels are always right.
    const stored = response.templateVersion?.questionsJson as QuestionLike[] | undefined
    const questions: QuestionLike[] = stored && stored.length > 0 ? stored : defaultQuestions
    const items = questions.flatMap((q): RoundItem[] => {
      const value = answers[q.id]
      if (!value || (Array.isArray(value) && value.length === 0)) return []
      return [{ id: q.id, section: q.section, prompt: q.prompt, value, text: asText(value) }]
    })
    const name = response.templateVersion?.template?.name || 'Discovery'
    const round = responses.length - index
    const body = items.map((i) => `${i.prompt}\n${i.text}`).join('\n\n')
    return { id: response.id, round, name, date: when(response.submittedAt), items, body }
  })
  const fullText =
    `Brand Discovery Summary: ${brandSpace!.name}\n\n` +
    rounds.map((r) => (rounds.length > 1 ? `Round ${r.round} (${r.name}, ${r.date})\n\n${r.body}` : r.body)).join('\n\n\n')

  return (
    <div className={`dash ${dashSerif.variable}`} style={{ maxWidth: 760, '--glow': brandColor(brandSpace!.name) } as React.CSSProperties}>
      <div className="dash-glow" aria-hidden="true" />
      <header style={{ margin: '12px 0 52px' }}>
        <Link href={`/brand-spaces/${params.id}`} style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
          ← {brandSpace!.name}
        </Link>
        <div className="page-head" style={{ marginTop: 16 }}>
          <div>
            <h1 className="dash-title">Brand Discovery Summary</h1>
            <p className="dash-sub">Everything provided during discovery, kept here for reference.</p>
          </div>
          {rounds.length > 0 && <CopyAllButton text={fullText} label="Copy all" />}
        </div>
      </header>

      {rounds.length === 0 ? (
        <div className="card-empty">No discovery responses yet.</div>
      ) : (
        rounds.map((r) => (
          <section key={r.id} className="dash-section">
            {rounds.length > 1 && (
              <div className="dash-h" style={{ alignItems: 'center' }}>
                <h2 style={{ display: 'flex', alignItems: 'baseline', gap: 14, flexWrap: 'wrap' }}>
                  <span>Round {r.round}</span>
                  <span style={{ fontFamily: 'var(--font-inter), sans-serif', fontSize: 14.5, color: 'var(--text-secondary)', letterSpacing: 0 }}>{r.name}</span>
                </h2>
                <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13.5, color: 'var(--text-muted)' }}>
                  {r.date}
                  <CopyIconButton text={r.body} label="Copy this round" />
                </span>
              </div>
            )}
            <div>
              {r.items.map((i) => (
                <div key={i.id} className="qa">
                  {i.section && <div className="qa-section">{i.section}</div>}
                  <div className="qa-head">
                    <div className="qa-q">{i.prompt}</div>
                    <CopyIconButton text={i.text} label="Copy answer" />
                  </div>
                  {Array.isArray(i.value) ? (
                    <div className="chips">
                      {i.value.map((v) => (
                        <span key={v} className="chip">{v}</span>
                      ))}
                    </div>
                  ) : (
                    <div className="qa-a">{i.value}</div>
                  )}
                </div>
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  )
}
