import { expect, test } from '@playwright/test'
import { addQuestionViaUi, DEFAULT_ANSWER, getAnswers, postQuestion, textOfLength, uniqueQuestion } from './helpers'

// R1: eine Frage und jede einzelne Antwort dürfen jeweils höchstens 255 Zeichen lang sein.

test('R1.1: Frage und Antwort mit 255 Zeichen werden über die API akzeptiert', async ({ request }) => {
  // Boundary case: 255 characters is the maximum allowed length, so this must still succeed,
  // and the content must be stored unchanged (not truncated).
  const question = textOfLength(255)
  const answer = textOfLength(255)
  expect((await postQuestion(request, question, [answer])).status()).toBe(201)

  const response = await getAnswers(request, question)
  const body = await response.json()
  expect(body.answers).toEqual([answer])
})

test('R1.2: Frage mit 256 Zeichen wird über die API abgelehnt', async ({ request }) => {
  // Known gap (see NOTES.md): Program.cs performs no length check at all, so this
  // currently fails against the implementation - intentional, to be documented in BUGS.md.
  const response = await postQuestion(request, textOfLength(256), [textOfLength(255)])
  expect(response.status()).toBe(400)
})

test('R1.3: Antwort mit 256 Zeichen wird über die API abgelehnt', async ({ request }) => {
  // Same known gap as R1.2, this time for an individual answer rather than the question.
  const response = await postQuestion(request, uniqueQuestion('R1.3'), [textOfLength(256)])
  expect(response.status()).toBe(400)
})

test('R1.4: eine Anfrage, in der eine von mehreren Antworten 256 Zeichen hat, wird über die API abgelehnt', async ({ request }) => {
  // Checks that every answer in the array is validated individually, not just the first one -
  // a valid answer alongside an invalid one must still reject the whole request.
  const response = await postQuestion(request, uniqueQuestion('R1.4'), [uniqueQuestion('ok'), textOfLength(256)])
  expect(response.status()).toBe(400)
})

test('R1.5: Frage mit 256 Zeichen wird über die Oberfläche abgelehnt', async ({ page, request }) => {
  // expectRequest: false - a correct fix might validate client-side and never send a POST
  // at all; waiting for one would then time out even though the requirement is satisfied.
  const question = textOfLength(256)
  await page.goto('/')
  await addQuestionViaUi(page, question, uniqueQuestion('Antwort'), { expectRequest: false })

  // Checked via the API rather than a UI message: a missing success message alone doesn't
  // prove rejection happened for the right reason (any other error would hide it too). This
  // holds regardless of whether a client-side or server-side fix ends up rejecting it.
  // Known gap (same root cause as R1.2): currently fails - the question gets stored anyway.
  const response = await getAnswers(request, question)
  const body = await response.json()
  expect(body.answers).toEqual([DEFAULT_ANSWER])
})

test('R1.6: Antwort mit 256 Zeichen wird über die Oberfläche abgelehnt', async ({ page, request }) => {
  // Same reasoning as R1.5, this time for an individual answer rather than the question.
  const question = uniqueQuestion('R1.6')
  await page.goto('/')
  await addQuestionViaUi(page, question, textOfLength(256), { expectRequest: false })

  const response = await getAnswers(request, question)
  const body = await response.json()
  expect(body.answers).toEqual([DEFAULT_ANSWER])
})
