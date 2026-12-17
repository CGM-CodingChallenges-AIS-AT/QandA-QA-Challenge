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
