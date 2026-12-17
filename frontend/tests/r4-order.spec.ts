import { expect, test } from '@playwright/test'
import { getAnswers, postQuestion, uniqueQuestion } from './helpers'

// R4: bei einer gespeicherten Frage werden alle Antworten in der eingegebenen Reihenfolge
// angezeigt, jeweils in einer eigenen Zeile.

test('R4.1: Antworten werden in Eingabereihenfolge zurückgegeben, nicht alphabetisch sortiert', async ({
  request,
}) => {
  // Order deliberately chosen so insertion order and alphabetical order differ
  // (Zebra, Mango, Apfel is not alphabetical) - otherwise a sorting bug couldn't be caught.
  const question = uniqueQuestion('R4.1')
  const answers = [uniqueQuestion('Zebra'), uniqueQuestion('Mango'), uniqueQuestion('Apfel')]
  await postQuestion(request, question, answers)

  const response = await getAnswers(request, question)
  const body = await response.json()
  // Known gap (see NOTES.md): Program.cs re-sorts answers alphabetically before returning
  // them, so this currently fails - the order comes back alphabetical instead of as entered.
  expect(body.answers).toEqual(answers)
})
