const minute = 60_000

export const HADRON_TEXT_JOB_TIMEOUT_MS = 15 * minute
export const HADRON_RESEARCH_JOB_TIMEOUT_MS = 30 * minute
export const HADRON_AGENT_JOB_TIMEOUT_MS = 60 * minute
export const HADRON_PROVIDER_REQUEST_TIMEOUT_MS = 30 * minute
export const HADRON_PROVIDER_IDLE_TIMEOUT_MS = 15 * minute
export const HADRON_CONTINUOUS_TURN_TIMEOUT_MS = 15 * minute
export const HADRON_REVIEW_WINDOW_MS = 20 * minute
export const HADRON_SYNTHESIS_WINDOW_MS = 15 * minute

/** Reserve time for the final report within the same task deadline. */
export function hadronReportMarginMs(timeoutMs: number): number {
  return Math.min(3 * minute, Math.floor(timeoutMs / 10))
}
