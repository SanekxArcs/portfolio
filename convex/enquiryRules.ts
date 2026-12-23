/** Enquiry rules shared by the form, the Convex mutation and the tests. No Convex imports here. */

export type EnquiryInput = {
  mode: 'project' | 'hiring'
  name: string
  email: string
  type: string
  brief: string
  budget: string
  timeline: string
}

export const enquiryLimits = {
  name: 100,
  email: 254,
  type: 100,
  brief: 3000,
  budget: 100,
  timeline: 100,
} as const

// One plain address: no display names, lists or whitespace, because it becomes the Reply-To header.
const emailPattern = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]+$/

/** Collapses line breaks and other control characters, so a value is safe in an email header. */
const singleLine = (value: string) => value.replace(/[\p{Cc}\p{Zl}\p{Zp}\s]+/gu, ' ').trim()

/** The cleaned enquiry, or null when a required field is missing or a value breaks a limit. */
export function parseEnquiry(input: EnquiryInput): EnquiryInput | null {
  const enquiry: EnquiryInput = {
    mode: input.mode,
    name: singleLine(input.name),
    email: input.email.trim(),
    type: input.mode === 'project' ? singleLine(input.type) : '',
    brief: input.brief.replace(/\r\n?/g, '\n').trim(),
    budget: singleLine(input.budget),
    timeline: singleLine(input.timeline),
  }
  if (!enquiry.name || !enquiry.brief || !emailPattern.test(enquiry.email)) return null
  for (const [field, limit] of Object.entries(enquiryLimits))
    if (enquiry[field as keyof typeof enquiryLimits].length > limit) return null
  return enquiry
}

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

/** The notification sent to the site owner. */
export function enquiryEmail(enquiry: EnquiryInput & {locale: string}) {
  const rows = [
    ['Name', enquiry.name],
    ['Email', enquiry.email],
    ['Type', enquiry.mode === 'hiring' ? 'Hiring' : enquiry.type || 'Project'],
    ['Budget', enquiry.budget || 'Not given'],
    ['Timeline', enquiry.timeline || 'Not given'],
    ['Site language', enquiry.locale],
  ]
  return {
    subject: singleLine(
      `${enquiry.mode === 'hiring' ? 'Hiring' : 'Project'} enquiry: ${enquiry.name}`,
    ),
    text: `${rows.map(([label, value]) => `${label}: ${value}`).join('\n')}\n\n${enquiry.brief}`,
    html: `<table cellpadding="4">${rows
      .map(
        ([label, value]) =>
          `<tr><td><strong>${label}</strong></td><td>${escapeHtml(value)}</td></tr>`,
      )
      .join('')}</table><p style="white-space:pre-wrap">${escapeHtml(enquiry.brief)}</p>`,
  }
}
