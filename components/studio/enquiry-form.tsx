'use client'

import {AnimatePresence, motion} from 'motion/react'
import {MotionSize} from './motion-size'
import {smoothEase, useStudioReducedMotion} from './motion-text'

import {MotionText} from '@/components/studio/motion-text'

import {useEffect, useRef, useState, type FormEvent} from 'react'
import {Check} from 'lucide-react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {api} from '@/convex/_generated/api'
import {enquiryLimits, parseEnquiry} from '@/convex/enquiryRules'
import type {Dictionary} from '@/lib/i18n/dictionaries'
import type {Locale} from '@/lib/i18n/locales'

// Volatile tab memory only: keep a brief while switching language, never persist contact details.
const unsentFields: Record<string, string> = {}

type EnquiryError = 'invalid' | 'limited' | 'failed'

export function EnquiryForm({
  d,
  locale,
  email,
  initialMode,
  initialService,
}: {
  d: Dictionary
  locale: Locale
  email: string
  initialMode: 'project' | 'hiring'
  initialService: string
}) {
  const [fields, setFields] = useState(() => ({...unsentFields}))
  const [mode, setMode] = useState(initialMode)
  const reduced = useStudioReducedMotion()
  const [error, setError] = useState<EnquiryError | null>(null)
  const [status, setStatus] = useState<'editing' | 'sending' | 'sent'>('editing')
  // State updates too late to stop a second submit in the same tick.
  const inFlight = useRef(false)
  const sentPanel = useRef<HTMLDivElement>(null)
  // The submit button is gone, so move focus to the confirmation that replaced it.
  useEffect(() => {
    if (status === 'sent') sentPanel.current?.focus({preventScroll: true})
  }, [status])
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (inFlight.current) return
    const data = new FormData(event.currentTarget)
    const value = (key: string) => String(data.get(key) ?? '')
    const enquiry = parseEnquiry({
      mode,
      name: value('name'),
      email: value('email'),
      type: value('type'),
      brief: value('brief'),
      budget: value('budget'),
      timeline: value('timeline'),
    })
    if (!enquiry) {
      setError('invalid')
      return
    }
    inFlight.current = true
    setError(null)
    setStatus('sending')
    try {
      // Loaded on submit: the rest of the public site needs no Convex client.
      const {ConvexHttpClient} = await import('convex/browser')
      const client = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!, {
        fetch: (input, init) =>
          fetch(input, {...init, signal: AbortSignal.timeout(20_000)}),
      })
      const result = await client.mutation(api.enquiries.submit, {
        ...enquiry,
        locale,
        website: value('website'),
      })
      if (result === 'accepted') {
        for (const key of Object.keys(unsentFields)) delete unsentFields[key]
        setFields({})
        setStatus('sent')
        return
      }
      setError(result === 'rejected' ? 'failed' : result)
      setStatus('editing')
    } catch (cause) {
      console.error('The enquiry was not sent.', cause)
      setError('failed')
      setStatus('editing')
    } finally {
      inFlight.current = false
    }
  }
  return (
    <div className="enquiry-panel">
      <div className="enquiry-modes" role="group" aria-label={d.contact.type}>
        {(['project', 'hiring'] as const).map((value) => (
          <motion.button
            layout
            key={value}
            type="button"
            aria-pressed={mode === value}
            disabled={status === 'sending'}
            onClick={() => {
              setMode(value)
              setError(null)
              setStatus('editing')
              const url = new URL(window.location.href)
              url.searchParams.set('intent', value)
              window.history.replaceState(null, '', url)
            }}
          >
            {mode === value && (
              <motion.span
                className="motion-tab-indicator"
                layoutId="enquiry-mode-indicator"
                transition={{duration: reduced ? 0 : 0.32, ease: smoothEase}}
              />
            )}
            <span className="motion-tab-label">
              <MotionText text={d.contact[value]} />
            </span>
          </motion.button>
        ))}
      </div>
      <MotionSize>
        <AnimatePresence initial={false} mode="popLayout">
          {status !== 'sent' && (
            <motion.form
              key="form"
              initial={{opacity: 0, y: 8}}
              animate={{opacity: 1, y: 0}}
              exit={{opacity: 0, y: -6}}
              transition={{duration: reduced ? 0 : 0.2, ease: smoothEase}}
              onSubmit={submit}
              noValidate
              aria-busy={status === 'sending'}
              onChange={(event) => {
                const target = event.target
                if (
                  (target instanceof HTMLInputElement ||
                    target instanceof HTMLSelectElement ||
                    target instanceof HTMLTextAreaElement) &&
                  target.name &&
                  target.name !== 'website'
                ) {
                  const value =
                    target.name === 'type'
                      ? (d.services.items.find(
                          (item) => item.title === target.value,
                        )?.id ?? 'other')
                      : target.value
                  unsentFields[target.name] = value
                  setFields((previous) => ({...previous, [target.name]: value}))
                }
              }}
            >
              <div className="enquiry-row">
                <label>
                  <MotionText text={d.contact.name} />
                  <input
                    name="name"
                    aria-label={d.contact.name}
                    defaultValue={fields.name ?? ''}
                    autoComplete="name"
                    required
                    maxLength={enquiryLimits.name}
                    aria-describedby={error === 'invalid' ? 'enquiry-error' : undefined}
                  />
                </label>
                <label>
                  <MotionText text={d.contact.email} />
                  <input
                    name="email"
                    aria-label={d.contact.email}
                    defaultValue={fields.email ?? ''}
                    type="email"
                    autoComplete="email"
                    required
                    maxLength={enquiryLimits.email}
                    aria-describedby={error === 'invalid' ? 'enquiry-error' : undefined}
                  />
                </label>
              </div>
              <AnimatePresence initial={false}>
                {mode === 'project' && (
                  <motion.div
                    key="service"
                    initial={{height: 0, opacity: 0}}
                    animate={{height: 'auto', opacity: 1}}
                    exit={{height: 0, opacity: 0}}
                    transition={{duration: reduced ? 0 : 0.3, ease: smoothEase}}
                    style={{overflow: 'clip', overflowClipMargin: '8px'}}
                  >
                    <label>
                      <MotionText text={d.contact.type} />
                      <Select
                        name="type"
                        items={[
                          ...d.services.items.map((item) => ({
                            value: item.title,
                            label: item.title,
                          })),
                          {
                            value: d.contact.otherType,
                            label: d.contact.otherType,
                          },
                        ]}
                        value={
                          (fields.type === 'other'
                            ? d.contact.otherType
                            : d.services.items.find(
                                (item) => item.id === fields.type,
                              )?.title) ||
                          (d.services.items.find(
                            (item) => item.id === initialService,
                          )?.title ??
                            d.services.items[0].title)
                        }
                        onValueChange={(value) => {
                          if (!value) return
                          const id =
                            d.services.items.find(
                              (item) => item.title === value,
                            )?.id ?? 'other'
                          unsentFields.type = id
                          setFields((previous) => ({...previous, type: id}))
                        }}
                      >
                        <SelectTrigger
                          className="enquiry-select-trigger"
                          aria-label={d.contact.type}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent
                          className="enquiry-select-popup"
                          align="start"
                          alignItemWithTrigger={false}
                        >
                          {d.services.items.map((item) => (
                            <SelectItem
                              key={item.id}
                              value={item.title}
                              className="enquiry-select-option"
                            >
                              {item.title}
                            </SelectItem>
                          ))}
                          <SelectItem
                            value={d.contact.otherType}
                            className="enquiry-select-option"
                          >
                            {d.contact.otherType}
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </label>
                  </motion.div>
                )}
              </AnimatePresence>
              <label>
                <MotionText text={d.contact.brief} />
                <textarea
                  name="brief"
                  aria-label={d.contact.brief}
                  defaultValue={fields.brief ?? ''}
                  required
                  rows={5}
                  maxLength={enquiryLimits.brief}
                  placeholder={
                    mode === 'project'
                      ? d.contact.briefProject
                      : d.contact.briefHiring
                  }
                  aria-describedby={error === 'invalid' ? 'enquiry-error' : undefined}
                />
              </label>
              <div className="enquiry-row">
                <label>
                  <MotionText text={d.contact.budget} />
                  <input
                    name="budget"
                    aria-label={d.contact.budget}
                    defaultValue={fields.budget ?? ''}
                    maxLength={enquiryLimits.budget}
                    placeholder={d.contact.unknown}
                  />
                </label>
                <label>
                  <MotionText text={d.contact.timeline} />
                  <input
                    name="timeline"
                    aria-label={d.contact.timeline}
                    defaultValue={fields.timeline ?? ''}
                    maxLength={enquiryLimits.timeline}
                    placeholder={d.contact.unknown}
                  />
                </label>
              </div>
              {/* Honeypot: off-screen and out of the tab order, so only bots fill it in. */}
              <div className="enquiry-trap" aria-hidden="true">
                <input
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  data-1p-ignore
                  data-lpignore="true"
                />
              </div>
              <AnimatePresence initial={false}>
                {error && (
                  <motion.p
                    initial={{height: 0, opacity: 0, y: -5}}
                    animate={{height: 'auto', opacity: 1, y: 0}}
                    exit={{height: 0, opacity: 0}}
                    transition={{duration: reduced ? 0 : 0.25}}
                    className="enquiry-error"
                    id="enquiry-error"
                    role="alert"
                  >
                    <MotionText text={d.contact[error]} />
                    {error !== 'invalid' && email && (
                      <>
                        {' '}
                        <a href={`mailto:${email}`}>{email}</a>
                      </>
                    )}
                  </motion.p>
                )}
              </AnimatePresence>
              <button
                className="studio-button primary"
                type="submit"
                aria-disabled={status === 'sending'}
              >
                <MotionText
                  text={status === 'sending' ? d.contact.sending : d.contact.submit}
                />
              </button>
              <p className="enquiry-note">
                <MotionText text={d.contact.note} />
              </p>
            </motion.form>
          )}
          {status === 'sent' && (
            <motion.div
              className="enquiry-sent"
              key="sent"
              ref={sentPanel}
              tabIndex={-1}
              role="status"
              initial={{opacity: 0, y: 8}}
              animate={{opacity: 1, y: 0}}
              exit={{opacity: 0, y: -6}}
              transition={{duration: reduced ? 0 : 0.25, ease: smoothEase}}
            >
              <h2>
                <Check size={24} aria-hidden="true" />
                <MotionText text={d.contact.sentTitle} />
              </h2>
              <p>
                <MotionText text={d.contact.sent} />
              </p>
              <button
                type="button"
                className="studio-button secondary"
                onClick={() => setStatus('editing')}
              >
                <MotionText text={d.contact.another} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </MotionSize>
    </div>
  )
}
