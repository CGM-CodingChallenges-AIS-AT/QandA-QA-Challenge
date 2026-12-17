import { expect, test } from '@playwright/test'
import { askQuestionViaUi, DEFAULT_ANSWER, getAnswers, postQuestion, uniqueQuestion } from './helpers'

// R3: eine gestellte Frage muss exakt mit einer gespeicherten Frage übereinstimmen - keine unscharfe Suche.

test('R3.1: eine exakt übereinstimmende Frage liefert die gespeicherten Antworten', async ({ request }) => {
  const question = uniqueQuestion('R3.1')
  const answer = uniqueQuestion('Antwort')

  await postQuestion(request, question, [answer])

  const response = await getAnswers(request, question)
  const body = await response.json()
  expect(body.answers).toEqual([answer])
})

test('R3.2: eine Frage in anderer Gross-/Kleinschreibung gilt als unbekannt', async ({ request }) => {
  // Expected per R3 (exakt): a case-different variant is a DIFFERENT question, so it should
  // fall back to the default text. Known gap (see NOTES.md): the backend's dictionary uses
  // StringComparer.OrdinalIgnoreCase, so this currently fails - the stored answer is found instead.
  const question = uniqueQuestion('R3.2')
  const answer = uniqueQuestion('Antwort')
  await postQuestion(request, question, [answer])

  const response = await getAnswers(request, question.toUpperCase())
  const body = await response.json()
  expect(body.answers).toEqual([DEFAULT_ANSWER])
})

test('R3.3: eine Frage mit zusaetzlichem Leerzeichen am Rand gilt als unbekannt', async ({ request }) => {
  // Open assumption (see NOTES.md), not a confirmed code fact - outcome not predicted here.
  const question = uniqueQuestion('R3.3')
  const answer = uniqueQuestion('Antwort')
  await postQuestion(request, question, [answer])

  const response = await getAnswers(request, ` ${question} `)
  const body = await response.json()
  expect(body.answers).toEqual([DEFAULT_ANSWER])
})

test('R3.4: eine Frage mit doppeltem inneren Leerzeichen gilt als unbekannt', async ({ request }) => {
  // Open assumption (see NOTES.md), not a confirmed code fact - outcome not predicted here.
  // uniqueQuestion() produces exactly one space (between label and token), so doubling the
  // first occurrence targets that one space.
  const question = uniqueQuestion('R3.4')
  const answer = uniqueQuestion('Antwort')
  await postQuestion(request, question, [answer])

  const doubledSpace = question.replace(' ', '  ')
  const response = await getAnswers(request, doubledSpace)
  const body = await response.json()
  expect(body.answers).toEqual([DEFAULT_ANSWER])
})

test('R3.5: eine Frage in anderer Gross-/Kleinschreibung wird ueber die Oberflaeche als unbekannt behandelt', async ({
  page,
  request,
}) => {
  // UI-level counterpart to R3.2. Expected to fail for the same reason (case-insensitive backend).
  const question = uniqueQuestion('R3.5')
  const answer = uniqueQuestion('Antwort')
  await postQuestion(request, question, [answer])

  await page.goto('/')
  await askQuestionViaUi(page, question.toUpperCase())
  await expect(page.getByRole('listitem')).toHaveText([DEFAULT_ANSWER])
})
