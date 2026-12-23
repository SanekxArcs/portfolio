import {v} from 'convex/values'
import {internal} from './_generated/api'
import {internalAction, internalMutation, internalQuery, mutation, type MutationCtx} from './_generated/server'
import {enquiryEmail, parseEnquiry} from './enquiryRules'

const HOUR = 60 * 60 * 1000
const MAX_PER_VISITOR = 5
/** Protects the inbox and the Resend quota when one sender uses many addresses. */
const MAX_IN_TOTAL = 40
/** Waits before the second and third delivery attempts. */
const RETRY_DELAYS = [60 * 1000, 10 * 60 * 1000]

async function currentWindow(ctx: MutationCtx, key: string) {
  const row = await ctx.db
    .query('enquiryLimits')
    .withIndex('by_key', (q) => q.eq('key', key))
    .first()
  // An expired row is replaced here in case its scheduled cleanup is late.
  if (row && row.expiresAt <= Date.now()) {
    await ctx.db.delete(row._id)
    return null
  }
  return row
}

/** Counts one accepted enquiry against each key, or returns false when any key is used up. */
async function takeSlot(ctx: MutationCtx, limits: {key: string; max: number}[]) {
  const windows = []
  for (const {key, max} of limits) windows.push({key, max, row: await currentWindow(ctx, key)})
  if (windows.some(({row, max}) => row && row.count >= max)) return false
  for (const {key, row} of windows) {
    if (row) {
      await ctx.db.patch(row._id, {count: row.count + 1})
      continue
    }
    const expiresAt = Date.now() + HOUR
    const id = await ctx.db.insert('enquiryLimits', {key, count: 1, expiresAt})
    // Rows hold the visitor's IP address, so they do not outlive the window.
    await ctx.scheduler.runAt(expiresAt, internal.enquiries.clearLimit, {id})
  }
  return true
}

/** Public: every check lives here, so calling it directly gains nothing over the form. */
export const submit = mutation({
  args: {
    mode: v.union(v.literal('project'), v.literal('hiring')),
    name: v.string(),
    email: v.string(),
    type: v.string(),
    brief: v.string(),
    budget: v.string(),
    timeline: v.string(),
    locale: v.union(v.literal('en'), v.literal('pl'), v.literal('uk')),
    /** Hidden from people; only bots fill it in. */
    website: v.string(),
  },
  returns: v.union(
    v.literal('accepted'),
    v.literal('invalid'),
    v.literal('limited'),
    v.literal('rejected'),
  ),
  handler: async (ctx, {website, locale, ...input}) => {
    if (website) return 'rejected'
    const enquiry = parseEnquiry(input)
    if (!enquiry) return 'invalid'
    const {ip} = await ctx.meta.getRequestMetadata()
    const allowed = await takeSlot(ctx, [
      {key: `ip:${ip ?? 'unknown'}`, max: MAX_PER_VISITOR},
      {key: 'all', max: MAX_IN_TOTAL},
    ])
    if (!allowed) return 'limited'
    const id = await ctx.db.insert('enquiries', {...enquiry, locale, emailStatus: 'pending'})
    await ctx.scheduler.runAfter(0, internal.enquiries.deliver, {id, attempt: 0})
    return 'accepted'
  },
})

export const clearLimit = internalMutation({
  args: {id: v.id('enquiryLimits')},
  handler: async (ctx, {id}) => {
    if (await ctx.db.get(id)) await ctx.db.delete(id)
  },
})

export const forDelivery = internalQuery({
  args: {id: v.id('enquiries')},
  handler: async (ctx, {id}) => {
    const enquiry = await ctx.db.get(id)
    const profile = await ctx.db.query('profile').first()
    return enquiry && {enquiry, recipient: profile?.contacts.email}
  },
})

export const recordDelivery = internalMutation({
  args: {
    id: v.id('enquiries'),
    emailStatus: v.union(v.literal('pending'), v.literal('sent'), v.literal('failed')),
    emailId: v.optional(v.string()),
    emailError: v.optional(v.string()),
  },
  handler: async (ctx, {id, emailStatus, emailId, emailError}) => {
    // Listed explicitly so a missing emailError clears the one from an earlier attempt.
    if (await ctx.db.get(id)) await ctx.db.patch(id, {emailStatus, emailId, emailError})
  },
})

/** Emails a saved enquiry to the owner. The enquiry stays saved whatever happens here. */
export const deliver = internalAction({
  args: {id: v.id('enquiries'), attempt: v.number()},
  handler: async (ctx, {id, attempt}) => {
    const found = await ctx.runQuery(internal.enquiries.forDelivery, {id})
    if (!found) return
    const {enquiry, recipient} = found
    const {RESEND_API_KEY: key, RESEND_FROM_EMAIL: from} = process.env
    let error: string
    let retry = false
    if (!key || !from || !recipient) {
      error = 'Email is not configured: RESEND_API_KEY, RESEND_FROM_EMAIL or the profile email is missing.'
    } else {
      try {
        const response = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${key}`,
            'Content-Type': 'application/json',
            // A retry after a lost response must not send a second copy.
            'Idempotency-Key': `enquiry-${id}`,
          },
          body: JSON.stringify({
            from: `O-D.DEV <${from}>`,
            to: [recipient],
            reply_to: enquiry.email,
            ...enquiryEmail(enquiry),
          }),
          signal: AbortSignal.timeout(20_000),
        })
        if (response.ok) {
          const {id: emailId} = (await response.json()) as {id: string}
          await ctx.runMutation(internal.enquiries.recordDelivery, {id, emailStatus: 'sent', emailId})
          return
        }
        error = `Resend ${response.status}: ${(await response.text()).slice(0, 300)}`
        retry = response.status === 429 || response.status >= 500
      } catch (cause) {
        error = `Resend request failed: ${cause instanceof Error ? cause.message : String(cause)}`
        retry = true
      }
    }
    const delay = retry ? RETRY_DELAYS[attempt] : undefined
    console.error(`Enquiry ${id} was not emailed (attempt ${attempt + 1}). ${error}`)
    await ctx.runMutation(internal.enquiries.recordDelivery, {
      id,
      emailStatus: delay === undefined ? 'failed' : 'pending',
      emailError: error,
    })
    if (delay !== undefined)
      await ctx.scheduler.runAfter(delay, internal.enquiries.deliver, {id, attempt: attempt + 1})
  },
})
