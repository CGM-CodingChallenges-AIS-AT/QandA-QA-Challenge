import { expect, test } from '@playwright/test'
import { askQuestionViaUi, DEFAULT_ANSWER, getAnswers, uniqueQuestion } from './helpers'

// R5: bei einer unbekannten Frage erscheint genau der feste Standardtext.

test('R5.1: eine nie gespeicherte Frage liefert über die API den Standardtext', async ({ request }) => {
  // uniqueQuestion() guarantees this question was never stored.
  const response = await getAnswers(request, uniqueQuestion('R5.1'))
  const body = await response.json()
  expect(body.answers).toEqual([DEFAULT_ANSWER])
})

test('R5.2: eine nie gespeicherte Frage zeigt über die Oberfläche genau den Standardtext an', async ({ page }) => {
  await page.goto('/')
  await askQuestionViaUi(page, uniqueQuestion('R5.2'))
  await expect(page.getByRole('listitem')).toHaveText([DEFAULT_ANSWER])
})

test('R5.3 (Beobachtung): eine Frage aus nur Leerzeichen wird über die API mit 400 abgelehnt', async ({ request }) => {
  // Open edge case (see NOTES.md): R5 doesn't specify this, documenting actual behavior
  // rather than asserting a disputed "correct" outcome. Program.cs:8 explicitly checks
  // string.IsNullOrWhiteSpace(question) and returns 400 - a whitespace-only question is
  // rejected outright, not treated as "unknown" (which would return the default text).
  const response = await request.get('/api/questions', { params: { question: '   ' } })
  expect(response.status()).toBe(400)
})
