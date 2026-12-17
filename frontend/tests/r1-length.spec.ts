import { expect, test } from '@playwright/test'
import { postQuestion, textOfLength } from './helpers'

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
