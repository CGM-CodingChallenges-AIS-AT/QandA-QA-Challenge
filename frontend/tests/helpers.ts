import type { APIRequestContext, APIResponse, Page } from '@playwright/test'

/**
 * The exact text (R5) returned/shown for an unknown question. Shared across R3 (exact-match
 * negatives fall back to this) and R5 (the default-text requirement itself).
 */
export const DEFAULT_ANSWER = 'Die Antwort auf die Frage nach dem Leben, dem Universum und dem ganzen Rest ist 42.'

/**
 * Returns a short token (timestamp + random suffix) that is unique on every call.
 *
 * The backend keeps all data in memory only, and `playwright.config.ts` sets
 * `reuseExistingServer: !process.env.CI`, so a running backend can persist across
 * multiple local test runs. A fixed question/answer text would therefore collide
 * with data left over from a previous run (e.g. trigger an unwanted 409). This
 * token keeps generated text distinct both within one run and across repeated runs
 * against the same backend process.
 */
export function uniqueToken(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

/**
 * Builds a question text from a human-readable `label` plus a `uniqueToken()`
 * suffix, e.g. `uniqueQuestion('Mittagessen')` -> "Mittagessen 1700000000-ab12cd?".
 *
 * Use this for tests where the exact text/length doesn't matter, only that the
 * question is new and won't collide with data from another test or a previous run.
 * For tests that need an exact character count (e.g. the R1 length boundaries),
 * use `textOfLength` instead, since this helper's length varies by label.
 */
export function uniqueQuestion(label: string): string {
  return `${label} ${uniqueToken()}?`
}

/**
 * Builds a string of EXACTLY `length` characters that is still unique per call.
 *
 * Used for the R1 character-limit boundary tests, where the question/answer text
 * must have a precise length (e.g. 255 or 256). A `uniqueToken()` is embedded at
 * the start so repeated calls don't collide, then padded with 'x' and cut to the
 * exact requested length. Assumes `length` is larger than a unique token
 * (true for the 255/256 boundaries this is written for).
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
 * Sends `GET /api/questions?question=...`.
 *
 * Returns the raw response, since this endpoint always answers `200` (either
 * the stored answers or the R5 default text) - the test decides which body it
 * expects, this helper only performs the call.
 */
export function getAnswers(request: APIRequestContext, question: string): Promise<APIResponse> {
  return request.get('/api/questions', { params: { question } })
}

/**
 * Fills and submits the "Frage hinzufügen" form in the UI.
 *
 * `answersText` is the raw textarea content (one answer per line, as a user
 * would type it) - it is not split into an array here, since that splitting
 * is itself part of the app's behavior under test (see R2/R4). Does not
 * navigate to the page and does not assert the outcome; callers do both,
 * since expectations (success message vs. error, validation blocking the
 * submit) differ per test.
 *
 * By default, waits for the resulting POST response before returning. Without
 * this, a caller that checks for the ABSENCE of something (e.g. no success
 * message) right after this function returns would race the async fetch +
 * React state update: the element genuinely doesn't exist yet immediately
 * after the click, so an absence check could pass on that transient gap
 * before the request even resolves, rather than on the settled outcome.
 *
 * Pass `expectRequest: false` for a test that must also pass if a future fix
 * rejects the input on the client side (e.g. validation added before the
 * fetch call) - in that case no POST is ever sent, and waiting for one would
 * make the test fail on a timeout even though the requirement is satisfied.
 * This mode waits for the network to go idle instead, which works whether or
 * not a request actually fires.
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
 * Fills and submits the "Frage stellen" form in the UI.
 *
 * Does not assert the outcome; callers check the rendered answers (or the
 * R5 default text) themselves. Waits for the resulting GET response before
 * returning, for the same race-condition reason as `addQuestionViaUi`.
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
