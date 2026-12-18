import { expect, test } from '@playwright/test'
import { postQuestion, uniqueQuestion } from './helpers'

// API-Vertrag (README): Duplikate und unvollständige Anfragen, nicht an ein einzelnes R gebunden.

test('V1: eine bereits gespeicherte Frage erneut hinzuzufügen wird über die API mit 409 abgelehnt', async ({ request }) => {
  const question = uniqueQuestion('V1')
  expect((await postQuestion(request, question, [uniqueQuestion('Antwort')])).status()).toBe(201)

  const response = await postQuestion(request, question, [uniqueQuestion('Antwort')])
  expect(response.status()).toBe(409)
})

test('V2: eine Anfrage ohne question-Feld wird über die API mit 400 abgelehnt', async ({ request }) => {
  // Uses a raw request here instead of postQuestion, since that helper's signature
  // always includes `question` - this case needs the field omitted entirely.
  const response = await request.post('/api/questions', { data: { answers: [uniqueQuestion('Antwort')] } })
  expect(response.status()).toBe(400)
})
