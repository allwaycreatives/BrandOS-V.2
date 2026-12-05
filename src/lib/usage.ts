import { db } from '@/lib/db'

// The free hosting plan lets the app send out about 10 GB a month. Everything big that leaves the server (photos, videos, downloads)
// goes through the gallery file routes, so counting it there gives a reliable early warning, and lets big downloads pause at 90%
// instead of the whole app being switched off at 100%.
//
// Counting problems must never break a download: every function here swallows its own errors.

const GB = 1024 ** 3
export const limitBytes = () => (Number(process.env.HOSTING_ORIGIN_LIMIT_GB) || 10) * GB // set HOSTING_ORIGIN_LIMIT_GB if the plan changes
const dayKey = (t = Date.now()) => new Date(t).toISOString().slice(0, 10)

export async function recordBytes(n: number): Promise<void> {
  if (!(n > 0)) return
  try {
    const day = dayKey()
    await db.usageDay.upsert({ where: { day }, create: { day, bytes: BigInt(Math.round(n)) }, update: { bytes: { increment: BigInt(Math.round(n)) } } })
  } catch {
    // the usage table may not exist yet, or the database may be busy: never let that affect a download
  }
}

let cached: { at: number; bytes: number } | null = null

// Bytes sent in the last 30 days (a rolling window, so it does not depend on the billing date). Remembered for a minute.
export async function bytesLast30Days(): Promise<number> {
  if (cached && Date.now() - cached.at < 60_000) return cached.bytes
  try {
    const agg = await db.usageDay.aggregate({ where: { day: { gte: dayKey(Date.now() - 29 * 86_400_000) } }, _sum: { bytes: true } })
    const bytes = Number(agg._sum.bytes ?? 0)
    cached = { at: Date.now(), bytes }
    return bytes
  } catch {
    return 0
  }
}

export type UsageLevel = 'ok' | 'warn' | 'high'
export const levelFor = (bytes: number): UsageLevel => {
  const f = bytes / limitBytes()
  return f >= 0.9 ? 'high' : f >= 0.7 ? 'warn' : 'ok'
}

// Wraps a response body so the bytes that actually leave the server are counted, even if the viewer stops watching halfway.
export function countBytes(body: ReadableStream<Uint8Array>, onDone: (bytes: number) => Promise<void> | void): ReadableStream<Uint8Array> {
  const reader = body.getReader()
  let sent = 0
  let finished = false
  const finish = async () => {
    if (finished) return
    finished = true
    try {
      await onDone(sent)
    } catch {
      /* counting is best effort */
    }
  }
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const { value, done } = await reader.read()
        if (done) {
          await finish()
          controller.close()
        } else {
          sent += value.byteLength
          controller.enqueue(value)
        }
      } catch (e) {
        await finish()
        controller.error(e)
      }
    },
    async cancel(reason) {
      await finish()
      await reader.cancel(reason)
    },
  })
}
