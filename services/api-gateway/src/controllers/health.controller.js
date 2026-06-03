/**
 * api-gateway — aggregated health controller
 *
 * Purpose:
 *   Returns gateway status plus parallel health probes for every registered
 *   microservice. Helps diagnose "login broken" when auth-service is down.
 *
 * Who calls it:
 *   - GET /health via health.routes.js
 *   - Frontend boot may call this before showing the login form
 *
 * HTTP semantics:
 *   - 200 when all upstreams ok
 *   - 503 when auth is down (login impossible) even if others are up
 *   - 200 degraded when non-auth services fail (app partially usable)
 */

const servicesConfig = require('../config/services.config');
const { probeService } = require('../utils/upstreamHealth');

class HealthController {
  /**
   * GET /health — build upstream status map and respond with hints for operators.
   */
  async get(req, res) {
    // Tuple list: [short key, base URL] — keys appear in JSON for dashboards
    const checks = [
      ['auth', servicesConfig.auth.url],
      ['user', servicesConfig.user.url],
      ['extinguisher', servicesConfig.extinguisher.url],
      ['inspection', servicesConfig.inspection.url],
      ['reporting', servicesConfig.reporting.url],
      ['notification', servicesConfig.notification.url],
    ];

    const upstreamStatus = {};
    // Probe all services concurrently to keep /health fast
    await Promise.all(
      checks.map(async ([key, url]) => {
        upstreamStatus[key] = await probeService(url);
      })
    );

    const allOk = Object.values(upstreamStatus).every((s) => s === 'ok');
    const authDown = upstreamStatus.auth === 'down';

    // Auth failure is treated as service unavailable for the SPA login path
    res.status(allOk ? 200 : authDown ? 503 : 200).json({
      success: allOk,
      data: {
        service: 'api-gateway',
        status: allOk ? 'ok' : 'degraded',
        timestamp: new Date().toISOString(),
        upstream: {
          auth: servicesConfig.auth.url,
          user: servicesConfig.user.url,
          extinguisher: servicesConfig.extinguisher.url,
          inspection: servicesConfig.inspection.url,
          reporting: servicesConfig.reporting.url,
          notification: servicesConfig.notification.url,
        },
        upstreamStatus,
        // Actionable hint only when login dependency is missing
        ...(authDown
          ? {
              hint: 'Login requires auth-service. From the project root run: npm run dev',
            }
          : {}),
      },
    });
  }
}

module.exports = new HealthController();
