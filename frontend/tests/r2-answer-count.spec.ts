import { expect, test } from '@playwright/test'
import { postQuestion, uniqueQuestion } from './helpers'

// R2: zu jeder Frage gehört mindestens eine Antwort; die Anzahl der Antworten ist nicht begrenzt.

test('R2.1: eine Frage ohne Antworten wird abgelehnt', async ({ request }) => {
  const response = await postQuestion(request, uniqueQuestion('R2.1'), [])
  expect(response.status()).toBe(400)
})

test('R2.2: eine Frage ohne answers-Feld wird abgelehnt', async ({ request }) => {
  // Uses a raw request here instead of postQuestion, since that helper's signature
  // always includes `answers` - this case needs the field omitted entirely.
  const response = await request.post('/api/questions', { data: { question: uniqueQuestion('R2.2') } })
  expect(response.status()).toBe(400)
})
