import { expect, test } from '@playwright/test'
import { addQuestionViaUi, askQuestionViaUi, uniqueQuestion } from './helpers'

// R6: Fragen können sowohl hinzugefügt als auch gestellt werden - beides über die Browseroberfläche.

test('R6.1: eine über die Oberfläche hinzugefügte Frage zeigt beim Stellen über die Oberfläche alle Antworten an (Reihenfolge siehe R4)', async ({
  page,
}) => {
  const question = uniqueQuestion('R6.1')
  const answers = [uniqueQuestion('Zebra'), uniqueQuestion('Mango'), uniqueQuestion('Apfel')]

  await page.goto('/')
  await addQuestionViaUi(page, question, answers.join('\n'))
  await expect(page.getByRole('status')).toHaveText('Frage gespeichert.')

  await askQuestionViaUi(page, question)
  const shown = await page.getByRole('listitem').allTextContents()

  // R6 only requires the correct answers to appear - not in which order (that's R4,
  // already covered separately by R4.1/R4.2). Compared order-agnostically so this
  // test's pass/fail reflects R6 alone, not the separately-documented R4 sorting bug.
  expect(shown.sort()).toEqual([...answers].sort())
})
