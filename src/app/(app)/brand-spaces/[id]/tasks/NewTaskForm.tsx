'use client'

import { useRef, useState } from 'react'
import UploadBar from '@/components/UploadBar'
import { useFileUpload } from '@/lib/useFileUpload'
import { createTask } from './actions'
import { todayDay } from '@/lib/format'

export default function NewTaskForm({
  brandSpaceId,
  assigneeOptions,
}: {
  brandSpaceId: string
  assigneeOptions: { id: string; label: string }[]
}) {
  // Attachments keep their original quality (compress: false); you still get progress, retry and cancel.
  const fileUp = useFileUpload({ compress: false })
  const [uploadedName, setUploadedName] = useState('')
  const [uploadedUrl, setUploadedUrl] = useState('')
  const uploading = fileUp.uploading

  const audioUp = useFileUpload({ compress: false })
  const [audioUploadedName, setAudioUploadedName] = useState('')
  const [audioUploadedUrl, setAudioUploadedUrl] = useState('')
  const audioUploading = audioUp.uploading

  async function attach(file: File, retrying = false) {
    setUploadedUrl('')
    const res = retrying ? await fileUp.retry() : await fileUp.run(file)
    if (res) {
      setUploadedUrl(res.url)
      setUploadedName(res.name)
    }
  }

  async function attachAudio(file: File, retrying = false) {
    setAudioUploadedUrl('')
    const res = retrying ? await audioUp.retry() : await audioUp.run(file)
    if (res) {
      setAudioUploadedUrl(res.url)
      setAudioUploadedName(res.name)
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) attach(file)
  }

  function handleAudioFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) attachAudio(file)
  }

  const formRef = useRef<HTMLFormElement>(null)
  const titleRef = useRef<HTMLInputElement>(null)

  // Add the task, then clear the form so you can add the next one straight away.
  async function submit(fd: FormData) {
    await createTask(brandSpaceId, fd)
    formRef.current?.reset()
    setUploadedUrl('')
    setUploadedName('')
    setAudioUploadedUrl('')
    setAudioUploadedName('')
    titleRef.current?.focus()
  }

  return (
    <form ref={formRef} action={submit} style={{ marginBottom: 44 }}>
      <div className="new-row">
        <input ref={titleRef} name="title" required placeholder="What needs doing?" autoComplete="off" style={{ flex: '1 1 260px' }} />
        <input type="date" name="dueDate" aria-label="Due date (optional)" min={todayDay()} style={{ flex: '0 1 170px' }} />
        <button className="primary" type="submit" disabled={uploading || audioUploading}>Add task</button>
      </div>

      <details className="more-options" style={{ marginTop: 12 }}>
        <summary>More options: details, a file, or an assignee</summary>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 14 }}>
          <textarea name="description" rows={2} placeholder="Any extra detail (optional)" />
          <select name="assigneeUserId" defaultValue="" aria-label="Assign to">
            <option value="">Unassigned</option>
            {assigneeOptions.map((a) => (
              <option key={a.id} value={a.id}>{a.label}</option>
            ))}
          </select>

          <div>
            <div style={{ fontSize: 13.5, color: 'var(--text-muted)', marginBottom: 6 }}>Working with a video or audio file? Attach it and you get creative tools: a transcript, feedback on your hook, and clip ideas.</div>
            <input type="file" onChange={handleFileChange} disabled={uploading} />
            {fileUp.item && fileUp.item.status !== 'done' && (
              <div style={{ marginTop: 8, maxWidth: 360 }}>
                <UploadBar item={fileUp.item} onCancel={fileUp.cancel} onRetry={() => attach(null as unknown as File, true)} onDismiss={fileUp.dismiss} />
              </div>
            )}
            {uploadedUrl && !uploading && <div style={{ fontSize: 13, color: 'var(--accent-text)', marginTop: 6 }}>{uploadedName} attached</div>}
          </div>

          <input name="fileLinkFallback" placeholder="Or paste a link to the file instead" />
          <input type="hidden" name="fileUrl" value={uploadedUrl} />

          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
            <div style={{ fontSize: 13.5, color: 'var(--text-muted)', marginBottom: 6 }}>Large video? Attach just the audio instead so it can be transcribed (optional)</div>
            <input type="file" accept="audio/*" onChange={handleAudioFileChange} disabled={audioUploading} />
            {audioUp.item && audioUp.item.status !== 'done' && (
              <div style={{ marginTop: 8, maxWidth: 360 }}>
                <UploadBar item={audioUp.item} onCancel={audioUp.cancel} onRetry={() => attachAudio(null as unknown as File, true)} onDismiss={audioUp.dismiss} />
              </div>
            )}
            {audioUploadedUrl && !audioUploading && <div style={{ fontSize: 13, color: 'var(--accent-text)', marginTop: 6 }}>{audioUploadedName} attached for transcription</div>}
            <input type="hidden" name="audioUrl" value={audioUploadedUrl} />
          </div>
        </div>
      </details>
    </form>
  )
}
