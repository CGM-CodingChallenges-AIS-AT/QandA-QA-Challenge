import { expect, test } from '@playwright/test'
import { addQuestionViaUi, askQuestionViaUi, getAnswers, postQuestion, uniqueQuestion } from './helpers'

// R4: bei einer gespeicherten Frage werden alle Antworten in der eingegebenen Reihenfolge
// angezeigt, jeweils in einer eigenen Zeile.

test('R4.1: Antworten werden über die API in Eingabereihenfolge zurückgegeben', async ({ request }) => {
  // Order deliberately chosen so insertion order and alphabetical order differ
  // (Zebra, Mango, Apfel is not alphabetical) - otherwise a sorting bug couldn't be caught.
  const question = uniqueQuestion('R4.1')
  const answers = [uniqueQuestion('Zebra'), uniqueQuestion('Mango'), uniqueQuestion('Apfel')]
  expect((await postQuestion(request, question, answers)).status()).toBe(201)

  const response = await getAnswers(request, question)
  const body = await response.json()
  // Known gap (see NOTES.md): Program.cs re-sorts answers alphabetically before returning
  // them, so this currently fails - the order comes back alphabetical instead of as entered.
  expect(body.answers).toEqual(answers)
})

test('R4.2: Antworten werden über die Oberfläche in Eingabereihenfolge angezeigt', async ({ page }) => {
  // Same deliberately non-alphabetical order as R4.1, now checked via the UI.
  const question = uniqueQuestion('R4.2')
  const answers = [uniqueQuestion('Zebra'), uniqueQuestion('Mango'), uniqueQuestion('Apfel')]

  await page.goto('/')
  await addQuestionViaUi(page, question, answers.join('\n'))
  await askQuestionViaUi(page, question)

  // Same known gap as R4.1, this time via the rendered list.
  await expect(page.getByRole('listitem')).toHaveText(answers)
})

test('R4.3: die Anzahl der Listenelemente entspricht der Anzahl der Antworten (über die Oberfläche)', async ({ page }) => {
  // Structural check, not about ordering: each answer must be its own element
  // (separate line), not merged into one text block.
  const question = uniqueQuestion('R4.3')
  const answers = [uniqueQuestion('A'), uniqueQuestion('B'), uniqueQuestion('C')]

  await page.goto('/')
  await addQuestionViaUi(page, question, answers.join('\n'))
  await askQuestionViaUi(page, question)

  await expect(page.getByRole('listitem')).toHaveCount(answers.length)
})
