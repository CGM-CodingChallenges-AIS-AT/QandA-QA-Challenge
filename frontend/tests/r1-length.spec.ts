import { expect, test } from '@playwright/test'
import { postQuestion, textOfLength, uniqueQuestion } from './helpers'

// R1: eine Frage und jede einzelne Antwort dürfen jeweils höchstens 255 Zeichen lang sein.

test('R1.1: Frage und Antwort mit 255 Zeichen werden akzeptiert', async ({ request }) => {
  // Boundary case: 255 characters is the maximum allowed length, so this must still succeed.
  const response = await postQuestion(request, textOfLength(255), [textOfLength(255)])
  expect(response.status()).toBe(201)
})

test('R1.2: Frage mit 256 Zeichen wird abgelehnt', async ({ request }) => {
  // Known gap (see NOTES.md): Program.cs performs no length check at all, so this
  // currently fails against the implementation - intentional, to be documented in BUGS.md.
  const response = await postQuestion(request, textOfLength(256), [textOfLength(255)])
  expect(response.status()).toBe(400)
})

test('R1.3: Antwort mit 256 Zeichen wird abgelehnt', async ({ request }) => {
  // Same known gap as R1.2, this time for an individual answer rather than the question.
  const response = await postQuestion(request, uniqueQuestion('R1.3'), [textOfLength(256)])
  expect(response.status()).toBe(400)
})

test('R1.4: eine von mehreren Antworten mit 256 Zeichen wird abgelehnt', async ({ request }) => {
  // Checks that every answer in the array is validated individually, not just the first one -
  // a valid answer alongside an invalid one must still reject the whole request.
  const response = await postQuestion(request, uniqueQuestion('R1.4'), [uniqueQuestion('ok'), textOfLength(256)])
  expect(response.status()).toBe(400)
})
