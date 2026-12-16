'use client'

import { useState, useTransition } from 'react'
import Menu from '@/components/Menu'
import { updateTaskStatus, updateTask, deleteTask, addTaskComment, transcribeAndReview, suggestClips } from './actions'
import { formatDue, dayValue, isOverdue, type DateLike } from '@/lib/format'

type Comment = { id: string; body: string; createdAt: string | Date; author: { name: string | null; email: string } }
type ClipSuggestion = { startTime: string; endTime: string; reason: string; quote: string }
type Task = {
  id: string
  title: string
  description: string | null
  fileUrl: string | null
  audioUrl: string | null
  status: string
  dueDate: DateLike
  assigneeUserId: string | null
  transcript: string | null
  aiFeedback: string | null
  clipSuggestions: unknown
  assignee: { name: string | null; email: string } | null
}

// One task: tick it off, open it for the details, and use the "..." menu to edit, start or delete it.
export default function TaskCard({
  brandSpaceId,
  task,
  comments,
  assigneeOptions,
}: {
  brandSpaceId: string
  task: Task
  comments: Comment[]
  assigneeOptions: { id: string; label: string }[]
}) {
  const [isPending, startTransition] = useTransition()
  const [status, setStatus] = useState(task.status)
  const [gone, setGone] = useState(false)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState('')

  // edit form
  const [title, setTitle] = useState(task.title)
  const [description, setDescription] = useState(task.description || '')
  const [due, setDue] = useState(dayValue(task.dueDate))
  const [assignee, setAssignee] = useState(task.assigneeUserId || '')

  // comments + creative tools
  const [draft, setDraft] = useState('')
  const [posting, setPosting] = useState(false)
  const [transcribing, setTranscribing] = useState(false)
  const [findingClips, setFindingClips] = useState(false)
  const [showTranscript, setShowTranscript] = useState(false)

  const done = status === 'done'
  const overdue = isOverdue(task.dueDate, status)
  const hasFile = !!(task.fileUrl || task.audioUrl)
  const clips: ClipSuggestion[] = Array.isArray(task.clipSuggestions) ? (task.clipSuggestions as ClipSuggestion[]) : []
  const assigneeName = task.assignee ? task.assignee.name || task.assignee.email : ''

  function setTo(next: string) {
    const before = status
    setStatus(next)
    startTransition(() => {
      updateTaskStatus(brandSpaceId, task.id, next).catch(() => setStatus(before))
    })
  }

  function save() {
    if (!title.trim()) return setError('A task needs a title.')
    setError('')
    startTransition(async () => {
      try {
        const res = await updateTask(brandSpaceId, task.id, { title, description, dueDate: due, assigneeUserId: assignee })
        if (!res.ok) return setError(res.error || 'Could not save.')
        setEditing(false)
      } catch {
        setError('Could not save. Please try again.')
      }
    })
  }

  function remove() {
    setGone(true)
    startTransition(async () => {
      try {
        await deleteTask(brandSpaceId, task.id)
      } catch {
        setGone(false)
        setError('Could not delete this task.')
      }
    })
  }

  function post() {
    if (!draft.trim()) return
    setPosting(true)
    startTransition(async () => {
      await addTaskComment(brandSpaceId, task.id, draft)
      setDraft('')
      setPosting(false)
    })
  }

  function run(kind: 'transcribe' | 'clips') {
    setError('')
    if (kind === 'transcribe') setTranscribing(true)
    else setFindingClips(true)
    startTransition(async () => {
      try {
        await (kind === 'transcribe' ? transcribeAndReview(brandSpaceId, task.id) : suggestClips(brandSpaceId, task.id))
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Something went wrong.')
      } finally {
        setTranscribing(false)
        setFindingClips(false)
      }
    })
  }

  if (gone) return null

  return (
    <div className={`tcard${done ? ' is-done' : ''}${isPending ? ' busy' : ''}`}>
      <div className="tcard-top">
        <button type="button" className={`task-check${done ? ' on' : status === 'in_progress' ? ' half' : ''}`} onClick={() => setTo(done ? 'open' : 'done')} aria-label={done ? 'Mark as not done' : 'Mark as done'} aria-pressed={done}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
        </button>

        <button type="button" className="tcard-main" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          <span className="task-title">{task.title}</span>
          <span className="task-meta">
            {status === 'in_progress' && <span>Working on it</span>}
            {assigneeName && <span>{assigneeName}</span>}
            {hasFile && <span>Has a file</span>}
            {comments.length > 0 && <span>{comments.length} {comments.length === 1 ? 'comment' : 'comments'}</span>}
          </span>
        </button>

        {task.dueDate && <span className={`task-due${overdue ? ' overdue' : ''}`}>{formatDue(task.dueDate)}</span>}

        <Menu label="Task options" iconOnly align="right">
          <button type="button" onClick={() => { setEditing(true); setOpen(true) }}>Edit</button>
          {!done && (
            <button type="button" onClick={() => setTo(status === 'in_progress' ? 'open' : 'in_progress')}>
              {status === 'in_progress' ? 'Back to to do' : 'Start working on it'}
            </button>
          )}
          {confirming ? (
            <button type="button" className="danger-on" onClick={remove}>Yes, delete this task</button>
          ) : (
            <button type="button" className="danger" onClick={() => { setConfirming(true); setTimeout(() => setConfirming(false), 4000) }}>Delete</button>
          )}
        </Menu>
      </div>

      {error && !editing && <div className="tcard-err">{error}</div>}

      {editing && (
        <div className="tcard-body">
          <div className="tcard-edit">
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Task title" aria-label="Task title" maxLength={200} />
            <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Extra detail (optional)" aria-label="Details" />
            <div className="tcard-edit-row">
              <label>
                <span>Due date</span>
                <input type="date" value={due} onChange={(e) => setDue(e.target.value)} />
              </label>
              <label>
                <span>Assigned to</span>
                <select value={assignee} onChange={(e) => setAssignee(e.target.value)}>
                  <option value="">Unassigned</option>
                  {assigneeOptions.map((a) => (
                    <option key={a.id} value={a.id}>{a.label}</option>
                  ))}
                </select>
              </label>
            </div>
            {error && <div className="tcard-err">{error}</div>}
            <div className="tcard-edit-actions">
              <button type="button" className="primary" onClick={save} disabled={isPending}>Save</button>
              <button type="button" className="link-btn" onClick={() => { setEditing(false); setError(''); setTitle(task.title); setDescription(task.description || ''); setDue(dayValue(task.dueDate)); setAssignee(task.assigneeUserId || '') }}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {open && !editing && (
        <div className="tcard-body">
          {task.description ? <p className="tcard-desc">{task.description}</p> : <p className="tcard-desc muted">No extra detail. Use Edit to add some.</p>}
          {task.fileUrl && (
            <a href={task.fileUrl} target="_blank" rel="noreferrer" className="tcard-file">View the attached file</a>
          )}

          {hasFile && (
            <div className="tcard-tools">
              <div className="tcard-tools-label">Creative tools</div>
              <div className="tcard-tools-row">
                {!task.aiFeedback && (
                  <button type="button" onClick={() => run('transcribe')} disabled={transcribing}>{transcribing ? 'Transcribing...' : 'Transcribe and review'}</button>
                )}
                {clips.length === 0 && (
                  <button type="button" onClick={() => run('clips')} disabled={findingClips}>{findingClips ? 'Finding clips...' : 'Suggest clips'}</button>
                )}
              </div>
              {error && <div className="tcard-err">{error}</div>}
              {task.aiFeedback && (
                <div className="tcard-ai">
                  <div className="tcard-ai-label">Feedback on the hook and structure</div>
                  <div style={{ whiteSpace: 'pre-wrap' }}>{task.aiFeedback}</div>
                  {task.transcript && (
                    <button type="button" className="link-btn" style={{ marginTop: 8 }} onClick={() => setShowTranscript((s) => !s)}>{showTranscript ? 'Hide transcript' : 'Show full transcript'}</button>
                  )}
                  {showTranscript && task.transcript && <div className="tcard-transcript">{task.transcript}</div>}
                </div>
              )}
              {clips.length > 0 && (
                <div className="tcard-clips">
                  {clips.map((clip, i) => (
                    <div key={i} className="tcard-clip">
                      <div className="tcard-clip-time">{clip.startTime} to {clip.endTime}</div>
                      <div>{clip.reason}</div>
                      <div className="muted">&ldquo;{clip.quote}&rdquo;</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="tcard-comments">
            {comments.map((c) => (
              <div key={c.id} className="tcard-comment">
                <span className="who">{c.author.name || c.author.email}</span>
                <span className="when">{new Date(c.createdAt).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</span>
                <div>{c.body}</div>
              </div>
            ))}
            <div className="tcard-reply">
              <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={comments.length ? 'Reply' : 'Ask a question or leave a note'} onKeyDown={(e) => { if (e.key === 'Enter') post() }} aria-label="Comment" />
              <button type="button" className="primary" onClick={post} disabled={posting || !draft.trim()}>{posting ? '...' : 'Send'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
