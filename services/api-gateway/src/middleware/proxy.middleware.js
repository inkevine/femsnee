/**
 * api-gateway — reverse proxy middleware factory
 *
 * Purpose:
 *   Forwards gateway /api/* traffic to internal microservices using
 *   http-proxy-middleware, preserving Authorization and Content-Type headers.
 *
 * Role in microservices:
 *   Transport layer only — no JWT validation, no RBAC. Downstream services
 *   run authenticate() from packages/shared after the request arrives.
 *
 * Who calls it:
 *   - gateway.routes.js mounts one proxy per service registry entry
 *
 * Path rewriting:
 *   - Express strips the mount path before the proxy runs.
 *   - Example: client POST /api/auth/login → auth-service POST /login
 *   - Inspection service uses serviceBasePath (/inspections, /maintenance).
 *
 * Errors:
 *   - Upstream down → 502 JSON (service unavailable)
 *   - Vite dev proxy may surface 503 if gateway not running
 */

const { createProxyMiddleware } = require('http-proxy-middleware');

/**
 * Create an Express middleware that proxies to one microservice.
 *
 * @param {string} target - Upstream base URL (e.g. http://localhost:3001)
 * @param {object} options
 * @param {string} [options.serviceBasePath] - Prefix prepended on upstream (e.g. '/inspections')
 * @param {string} [options.serviceName] - Label for logs and 502 JSON body
 * @returns {import('http-proxy-middleware').RequestHandler}
 */
function createServiceProxy(target, options = {}) {
  const { serviceBasePath = '', serviceName = 'upstream' } = options;

  return createProxyMiddleware({
    target,
    changeOrigin: true,
    // Map stripped path to upstream service route tree
    pathRewrite: (path) => {
      if (!serviceBasePath) return path;
      if (path === '/' || path === '') return serviceBasePath;
      return `${serviceBasePath}${path}`;
    },
    on: {
      /**
       * Before the request leaves the gateway — forward auth headers the SPA sends.
       */
      proxyReq: (proxyReq, req) => {
        // JWT Bearer — required for protected routes on user, inspection, etc.
        if (req.headers.authorization) {
          proxyReq.setHeader('Authorization', req.headers.authorization);
        }
        if (req.headers['content-type']) {
          proxyReq.setHeader('Content-Type', req.headers['content-type']);
        }
      },
      /**
       * Connection refused, ECONNRESET, etc. — return structured 502 instead of hanging.
       */
      error: (err, req, res) => {
        console.error(
          `[api-gateway] ${serviceName} unavailable ${req.method} ${req.originalUrl}:`,
          err.message
        );
        if (!res.headersSent) {
          const hint =
            serviceName === 'auth-service'
              ? 'Start the full backend from the project root: npm run dev (auth must be listening on port 3001).'
              : 'Restart the backend: npm run dev';
          res.status(502).json({
            success: false,
            code: 'UPSTREAM_UNAVAILABLE',
            service: serviceName,
            message: `${serviceName} is not running. ${hint}`,
          });
        }
      },
    },
  });
}

module.exports = { createServiceProxy };
