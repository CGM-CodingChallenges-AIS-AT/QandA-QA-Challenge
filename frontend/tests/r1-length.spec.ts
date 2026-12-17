import { expect, test } from '@playwright/test'
import { postQuestion, textOfLength } from './helpers'

// R1: eine Frage und jede einzelne Antwort dürfen jeweils höchstens 255 Zeichen lang sein.

test('R1.1: Frage und Antwort mit 255 Zeichen werden akzeptiert', async ({ request }) => {
  // Boundary case: 255 characters is the maximum allowed length, so this must still succeed.
  const response = await postQuestion(request, textOfLength(255), [textOfLength(255)])
  expect(response.status()).toBe(201)
})
