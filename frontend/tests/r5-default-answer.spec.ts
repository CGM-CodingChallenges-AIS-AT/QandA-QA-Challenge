import { expect, test } from '@playwright/test'
import { askQuestionViaUi, DEFAULT_ANSWER, getAnswers, uniqueQuestion } from './helpers'

// R5: bei einer unbekannten Frage erscheint genau der feste Standardtext.

test('R5.1: eine nie gespeicherte Frage liefert über die API den Standardtext', async ({ request }) => {
  // uniqueQuestion() guarantees this question was never stored.
  const response = await getAnswers(request, uniqueQuestion('R5.1'))
  const body = await response.json()
  expect(body.answers).toEqual([DEFAULT_ANSWER])
})

test('R5.2: eine nie gespeicherte Frage liefert über die Oberfläche den Standardtext', async ({ page }) => {
  await page.goto('/')
  await askQuestionViaUi(page, uniqueQuestion('R5.2'))
  await expect(page.getByRole('listitem')).toHaveText([DEFAULT_ANSWER])
})
