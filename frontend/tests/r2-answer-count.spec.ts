import { expect, test } from '@playwright/test'
import { postQuestion, uniqueQuestion } from './helpers'

// R2: zu jeder Frage gehört mindestens eine Antwort; die Anzahl der Antworten ist nicht begrenzt.

test('R2.1: eine Frage ohne Antworten wird abgelehnt', async ({ request }) => {
  const response = await postQuestion(request, uniqueQuestion('R2.1'), [])
  expect(response.status()).toBe(400)
})
