import type { APIRequestContext, APIResponse, Page } from '@playwright/test'

/**
 * The exact text (R5) returned/shown for an unknown question. Shared across R3 (exact-match
 * negatives fall back to this) and R5 (the default-text requirement itself).
 */
export const DEFAULT_ANSWER = 'Die Antwort auf die Frage nach dem Leben, dem Universum und dem ganzen Rest ist 42.'

/**
 * Returns a short token (timestamp + random suffix) that is unique on every call.
 *
 * Used to keep question/answer text distinct across test runs, since the backend
 * keeps data in memory and a reused server (see `playwright.config.ts`) can still
 * hold data from a previous run.
 */
export function uniqueToken(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

/**
 * Builds a question text from a human-readable `label` plus a `uniqueToken()` suffix.
 *
 * Use for tests where only uniqueness matters, not exact length - for exact
 * lengths (e.g. the R1 boundaries), use `textOfLength` instead.
 */
export function uniqueQuestion(label: string): string {
  return `${label} ${uniqueToken()}?`
}

/**
 * Builds a string of EXACTLY `length` characters, still unique per call via an
 * embedded `uniqueToken()` prefix padded with 'x'. Used for the R1 length-boundary
 * tests (e.g. 255/256 characters); assumes `length` is larger than a token.
 */
export function textOfLength(length: number): string {
  const token = uniqueToken()
  return (token + 'x'.repeat(length)).slice(0, length)
}

/**
 * Sends `POST /api/questions` with the given question and answers.
 *
 * Returns the raw response rather than asserting anything itself, since
 * different tests expect different outcomes here (201, 400, or 409).
 */
export function postQuestion(
  request: APIRequestContext,
  question: string,
  answers: string[],
): Promise<APIResponse> {
  return request.post('/api/questions', { data: { question, answers } })
}

/**
 * Sends `GET /api/questions?question=...` and returns the raw response - this
 * endpoint always answers `200`, so the test itself decides which body it expects.
 */
export function getAnswers(request: APIRequestContext, question: string): Promise<APIResponse> {
  return request.get('/api/questions', { params: { question } })
}

/**
 * Fills and submits the "Frage hinzufügen" form; `answersText` is the raw,
 * unsplit textarea content (splitting it is app behavior under test). Waits
 * for the resulting POST by default, so a caller checking for the ABSENCE of
 * something doesn't race the pending request; pass `expectRequest: false` if
 * a client-side fix might reject the input before any request is sent.
 */
export async function addQuestionViaUi(
  page: Page,
  question: string,
  answersText: string,
  { expectRequest = true }: { expectRequest?: boolean } = {},
): Promise<void> {
  await page.getByLabel('Frage', { exact: true }).fill(question)
  await page.getByLabel('Antworten (eine pro Zeile)').fill(answersText)

  if (expectRequest) {
    await Promise.all([
      page.waitForResponse(
        (response) => response.url().includes('/api/questions') && response.request().method() === 'POST',
      ),
      page.getByRole('button', { name: 'Frage speichern' }).click(),
    ])
  } else {
    // If a client-side check blocks the submit, no POST is sent: then continue after the timeout.
    await Promise.all([
      page.waitForResponse(
        (r) => r.url().includes('/api/questions') && r.request().method() === 'POST',
        { timeout: 5_000 },
      ).catch(() => {}),
      page.getByRole('button', { name: 'Frage speichern' }).click(),
    ])
  }
}

/**
 * Fills and submits the "Frage stellen" form, and waits for the resulting GET
 * response before returning (same race-condition reason as `addQuestionViaUi`).
 * Does not assert the outcome - callers check the rendered answers themselves.
 */
export async function askQuestionViaUi(page: Page, question: string): Promise<void> {
  await page.getByLabel('Gesuchte Frage').fill(question)
  await Promise.all([
    page.waitForResponse(
      (response) => response.url().includes('/api/questions') && response.request().method() === 'GET',
    ),
    page.getByRole('button', { name: 'Antworten anzeigen' }).click(),
  ])
}
