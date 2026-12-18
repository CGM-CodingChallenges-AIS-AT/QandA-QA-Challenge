import { expect, test } from '@playwright/test'
import { addQuestionViaUi, getAnswers, postQuestion, uniqueQuestion } from './helpers'

// R2: zu jeder Frage gehört mindestens eine Antwort; die Anzahl der Antworten ist nicht begrenzt.

test('R2.1: eine Frage ohne Antworten wird über die API abgelehnt', async ({ request }) => {
  const response = await postQuestion(request, uniqueQuestion('R2.1'), [])
  expect(response.status()).toBe(400)
})

test('R2.2: eine Frage ohne answers-Feld wird über die API abgelehnt', async ({ request }) => {
  // Uses a raw request here instead of postQuestion, since that helper's signature
  // always includes `answers` - this case needs the field omitted entirely.
  const response = await request.post('/api/questions', { data: { question: uniqueQuestion('R2.2') } })
  expect(response.status()).toBe(400)
})

test('R2.3: eine Frage mit 50 Antworten wird über die API gespeichert und alle Antworten sind abrufbar', async ({ request }) => {
  // R2 states the number of answers is unbounded - 50 is an arbitrary but clearly
  // "many" count to exercise that, well beyond the 1-2 answers used elsewhere.
  const question = uniqueQuestion('R2.3')
  const answers = Array.from({ length: 50 }, (_, i) => uniqueQuestion(`A${i}`))

  const postResponse = await postQuestion(request, question, answers)
  expect(postResponse.status()).toBe(201)

  const getResponse = await getAnswers(request, question)
  const body = await getResponse.json()
  expect(body.answers).toHaveLength(50)
})

test('R2.4: eine Antwort aus nur Leerzeichen lehnt die gesamte Anfrage über die API ab', async ({ request }) => {
  // One blank answer among otherwise valid ones must still reject the whole request,
  // not just silently drop that one entry.
  const response = await postQuestion(request, uniqueQuestion('R2.4'), ['A', '   ', 'B'])
  expect(response.status()).toBe(400)
})

test('R2.5 (Beobachtung): eine Leerzeile über die Oberfläche wird stillschweigend verworfen', async ({ page, request }) => {
  // Unlike R2.4 (API), the UI filters blank lines out of the textarea content before
  // sending the request at all (App.tsx:29) - so the same blank-line input succeeds
  // here instead of being rejected, with fewer answers than lines typed.
  const question = uniqueQuestion('R2.5')
  const answersText = 'asdf\n   \nqwer'
  const linesTyped = answersText.split('\n')

  await page.goto('/')
  await addQuestionViaUi(page, question, answersText)
  await expect(page.getByRole('status')).toHaveText('Frage gespeichert.')

  const response = await getAnswers(request, question)
  const body = await response.json()
  expect(body.answers).toHaveLength(2)
  // Makes the discrepancy explicit: fewer answers were stored than lines were typed.
  expect(linesTyped.length).toBeGreaterThan(body.answers.length)
})
