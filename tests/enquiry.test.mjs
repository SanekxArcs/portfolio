import {test} from 'node:test'
import assert from 'node:assert/strict'
import {enquiryEmail, enquiryLimits, parseEnquiry} from '../convex/enquiryRules.ts'

const valid = {
  mode: 'project',
  name: 'Ada',
  email: 'ada@example.com',
  type: 'Website',
  brief: 'A new site',
  budget: '',
  timeline: '',
}

test('an enquiry needs a name, one valid email address and a brief', () => {
  assert.deepEqual(parseEnquiry(valid), valid)
  for (const change of [
    {name: '  '},
    {brief: '\n'},
    {email: ''},
    {email: 'ada@example'},
    {email: 'a@example.com,b@example.com'},
    {email: 'Ada <ada@example.com>'},
    {email: 'ada@example.com\r\nBcc: b@example.com'},
  ])
    assert.equal(parseEnquiry({...valid, ...change}), null, JSON.stringify(change))
})

test('every field accepts its limit and rejects one character more', () => {
  for (const [field, limit] of Object.entries(enquiryLimits)) {
    const fill = (length) =>
      field === 'email' ? 'a'.repeat(length - 12) + '@example.com' : 'a'.repeat(length)
    assert.ok(parseEnquiry({...valid, [field]: fill(limit)}), field)
    assert.equal(parseEnquiry({...valid, [field]: fill(limit + 1)}), null, field)
  }
})

test('the email escapes visitor input and keeps line breaks out of the subject', () => {
  const enquiry = parseEnquiry({
    ...valid,
    name: 'Ada\r\nBcc: b@example.com',
    brief: '<img src=x onerror="alert(1)">\r\nTom & \'Co\'',
  })
  const {subject, html, text} = enquiryEmail({...enquiry, locale: 'en'})
  assert.equal(subject, 'Project enquiry: Ada Bcc: b@example.com')
  assert.ok(!html.includes('<img'))
  assert.ok(html.includes('&lt;img src=x onerror=&quot;alert(1)&quot;&gt;\nTom &amp; &#39;Co&#39;'))
  assert.ok(text.endsWith('<img src=x onerror="alert(1)">\nTom & \'Co\''))
})
