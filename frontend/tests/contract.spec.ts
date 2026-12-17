import { expect, test } from '@playwright/test'
import { postQuestion, uniqueQuestion } from './helpers'

// API-Vertrag (README): Duplikate und unvollständige Anfragen, nicht an ein einzelnes R gebunden.

test('V1: eine bereits gespeicherte Frage erneut hinzuzufügen wird mit 409 abgelehnt', async ({ request }) => {
  const question = uniqueQuestion('V1')
  await postQuestion(request, question, [uniqueQuestion('Antwort')])

  const response = await postQuestion(request, question, [uniqueQuestion('Antwort')])
  expect(response.status()).toBe(409)
})
