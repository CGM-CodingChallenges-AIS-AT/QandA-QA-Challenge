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
