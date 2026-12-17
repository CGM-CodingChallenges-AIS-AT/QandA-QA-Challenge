import { expect, test } from '@playwright/test'
import { getAnswers, postQuestion, uniqueQuestion } from './helpers'

// R3: eine gestellte Frage muss exakt mit einer gespeicherten Frage übereinstimmen - keine unscharfe Suche.

test('R3.1: eine exakt übereinstimmende Frage liefert die gespeicherten Antworten', async ({ request }) => {
  const question = uniqueQuestion('R3.1')
  const answer = uniqueQuestion('Antwort')

  await postQuestion(request, question, [answer])

  const response = await getAnswers(request, question)
  const body = await response.json()
  expect(body.answers).toEqual([answer])
})
