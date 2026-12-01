export const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000;
export const INACTIVITY_WARNING_MS = 60 * 1000;

export function inactivityState(lastActivity: number, now: number) {
  const remaining = Math.max(0, INACTIVITY_TIMEOUT_MS - Math.max(0, now - lastActivity));
  return { remaining, expired: remaining === 0, warning: remaining > 0 && remaining <= INACTIVITY_WARNING_MS };
}