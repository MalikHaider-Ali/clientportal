/**
 * Stands in for an API call during the UI-only pass: waits about as long as a
 * real request, then resolves. Nothing is sent anywhere. Each call site is
 * replaced by `api(...)` from lib/client/api.ts when its endpoint exists.
 */
export function stubRequest(milliseconds = 700): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}
