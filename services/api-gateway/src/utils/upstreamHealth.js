/**
 * api-gateway — upstream microservice health probes
 *
 * Purpose:
 *   Lightweight HTTP client that hits each service's GET /health with a short
 *   timeout so the gateway /health endpoint stays responsive.
 *
 * Who calls it:
 *   - health.controller.js during aggregated health checks
 *
 * Returns:
 *   'ok' | 'degraded' | 'down' — interpreted by the health controller for HTTP status.
 */

/** Abort fetch after 2s so one slow service does not block the whole probe */
const PROBE_MS = 2000;

/**
 * Probe a single microservice /health endpoint.
 *
 * @param {string} url - Base URL (e.g. http://localhost:3001)
 * @returns {Promise<'ok'|'degraded'|'down'>}
 */
async function probeService(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROBE_MS);
  try {
    const res = await fetch(`${url.replace(/\/$/, '')}/health`, {
      signal: controller.signal,
    });
    if (!res.ok) return 'down';
    const body = await res.json().catch(() => ({}));
    // Shared success() shape: data.status === 'ok' or legacy success flag
    return body?.data?.status === 'ok' || body?.success ? 'ok' : 'degraded';
  } catch {
    // Network error, timeout, or connection refused → treat as down
    return 'down';
  } finally {
    clearTimeout(timer);
  }
}

module.exports = { probeService };
