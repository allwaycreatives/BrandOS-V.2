import { db } from '@/lib/db'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { assertBrandSpaceAccess } from '@/lib/auth'
import { discoveryQuestions as defaultQuestions } from '@/lib/discoveryQuestions'
import { dashSerif } from '@/components/dashboard/dashFont'
import { brandColor } from '@/lib/brandColor'

type QuestionLike = { id: string; prompt: string; section?: string }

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

  return (
    <div className={`dash ${dashSerif.variable}`} style={{ maxWidth: 760, '--glow': brandColor(brandSpace!.name) } as React.CSSProperties}>
      <div className="dash-glow" aria-hidden="true" />
      <header style={{ margin: '12px 0 52px' }}>
        <Link href={`/brand-spaces/${params.id}`} style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
          ← {brandSpace!.name}
        </Link>
        <h1 className="dash-title" style={{ marginTop: 16 }}>Brand Discovery Summary</h1>
        <p className="dash-sub">Everything provided during discovery, kept here for reference.</p>
      </header>

      {responses.length === 0 ? (
        <div className="card-empty">No discovery responses yet.</div>
      ) : (
        responses.map((response, index) => {
          const answers = (response.answersJson as Record<string, string | string[]>) || {}
          // Use the actual question set that produced this response, so labels are always right.
          const stored = response.templateVersion?.questionsJson as QuestionLike[] | undefined
          const questions: QuestionLike[] = stored && stored.length > 0 ? stored : defaultQuestions
          const round = responses.length - index
          return (
            <section key={response.id} className="dash-section">
              {responses.length > 1 && (
                <div className="dash-h" style={{ alignItems: 'baseline' }}>
                  <h2 style={{ display: 'flex', alignItems: 'baseline', gap: 14, flexWrap: 'wrap' }}>
                    <span>Round {round}</span>
                    <span style={{ fontFamily: 'var(--font-inter), sans-serif', fontSize: 14.5, color: 'var(--text-secondary)', letterSpacing: 0 }}>{response.templateVersion?.template?.name || 'Discovery'}</span>
                  </h2>
                  <span style={{ fontSize: 13.5, color: 'var(--text-muted)' }}>{when(response.submittedAt)}</span>
                </div>
              )}
              <div>
                {questions.map((q) => {
                  const value = answers[q.id]
                  if (!value || (Array.isArray(value) && value.length === 0)) return null
                  return (
                    <div key={q.id} className="qa">
                      {q.section && <div className="qa-section">{q.section}</div>}
                      <div className="qa-q">{q.prompt}</div>
                      {Array.isArray(value) ? (
                        <div className="chips">
                          {value.map((v) => (
                            <span key={v} className="chip">{v}</span>
                          ))}
                        </div>
                      ) : (
                        <div className="qa-a">{value}</div>
                      )}
                    </div>
                  )
                })}
              </div>
            </section>
          )
        })
      )}
    </div>
  )
}
