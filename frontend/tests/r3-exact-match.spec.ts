import { expect, test } from '@playwright/test'
import { askQuestionViaUi, DEFAULT_ANSWER, getAnswers, postQuestion, uniqueQuestion } from './helpers'

// R3: eine gestellte Frage muss exakt mit einer gespeicherten Frage übereinstimmen - keine unscharfe Suche.

test('R3.1: eine exakt übereinstimmende Frage liefert über die API die gespeicherten Antworten', async ({ request }) => {
  const question = uniqueQuestion('R3.1')
  const answer = uniqueQuestion('Antwort')

  expect((await postQuestion(request, question, [answer])).status()).toBe(201)

  const response = await getAnswers(request, question)
  const body = await response.json()
  expect(body.answers).toEqual([answer])
})

test('R3.2: eine Frage in anderer Groß-/Kleinschreibung gilt über die API als unbekannt', async ({ request }) => {
  // Expected per R3 (exakt): a case-different variant is a DIFFERENT question, so it should
  // fall back to the default text. Known gap (see NOTES.md): the backend's dictionary uses
  // StringComparer.OrdinalIgnoreCase, so this currently fails - the stored answer is found instead.
  const question = uniqueQuestion('R3.2')
  const answer = uniqueQuestion('Antwort')
  expect((await postQuestion(request, question, [answer])).status()).toBe(201)

  const response = await getAnswers(request, question.toUpperCase())
  const body = await response.json()
  expect(body.answers).toEqual([DEFAULT_ANSWER])
})

test('R3.3: eine Frage mit zusätzlichem Leerzeichen am Rand gilt über die API als unbekannt', async ({ request }) => {
  // Confirmed (see NOTES.md): the backend does not trim the question before lookup.
  const question = uniqueQuestion('R3.3')
  const answer = uniqueQuestion('Antwort')
  expect((await postQuestion(request, question, [answer])).status()).toBe(201)

  const response = await getAnswers(request, ` ${question} `)
  const body = await response.json()
  expect(body.answers).toEqual([DEFAULT_ANSWER])
})

test('R3.4: eine Frage mit doppeltem inneren Leerzeichen gilt über die API als unbekannt', async ({ request }) => {
  // Confirmed (see NOTES.md): the backend does not normalize internal whitespace before lookup.
  // uniqueQuestion() produces exactly one space (between label and token), so doubling the
  // first occurrence targets that one space.
  const question = uniqueQuestion('R3.4')
  const answer = uniqueQuestion('Antwort')
  expect((await postQuestion(request, question, [answer])).status()).toBe(201)

  const doubledSpace = question.replace(' ', '  ')
  const response = await getAnswers(request, doubledSpace)
  const body = await response.json()
  expect(body.answers).toEqual([DEFAULT_ANSWER])
})

test('R3.5: eine Frage in anderer Groß-/Kleinschreibung wird über die Oberfläche als unbekannt behandelt', async ({
  page,
  request,
}) => {
  // UI-level counterpart to R3.2. Expected to fail for the same reason (case-insensitive backend).
  const question = uniqueQuestion('R3.5')
  const answer = uniqueQuestion('Antwort')
  expect((await postQuestion(request, question, [answer])).status()).toBe(201)

  await page.goto('/')
  await askQuestionViaUi(page, question.toUpperCase())
  await expect(page.getByRole('listitem')).toHaveText([DEFAULT_ANSWER])
})

test('R3.6: eine Frage, die sich nur in Groß-/Kleinschreibung unterscheidet, wird über die API als neue Frage gespeichert', async ({ request }) => {
  // Expected per R3 (exakt): a case-different text is a different question, so storing it
  // should succeed as a new entry rather than being rejected as a duplicate. Known gap (see
  // NOTES.md): the same case-insensitive comparer used for lookup is also used for the
  // duplicate check, so this currently fails with 409 instead of 201.
  const question = uniqueQuestion('R3.6')
  expect((await postQuestion(request, question, [uniqueQuestion('Antwort')])).status()).toBe(201)

  const response = await postQuestion(request, question.toUpperCase(), [uniqueQuestion('Antwort')])
  expect(response.status()).toBe(201)
})
