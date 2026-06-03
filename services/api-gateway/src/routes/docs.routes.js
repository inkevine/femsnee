/**
 * api-gateway — Swagger / OpenAPI documentation routes
 *
 * Purpose:
 *   Serves interactive API docs from the monorepo openapi.yaml so developers
 *   can try endpoints without reading each service separately.
 *
 * Role in microservices:
 *   Documentation-only; does not proxy. Spec describes the unified /api/* surface.
 *
 * Who calls it:
 *   - Developers: browser http://localhost:3000/api-docs
 *   - CI may fetch /api-docs/json for contract tests
 */

const express = require('express');
const path = require('path');
const swaggerUi = require('swagger-ui-express');
const YAML = require('yamljs');

const router = express.Router();
// Spec lives at repo root docs/openapi (four levels up from src/routes)
const openApiPath = path.join(__dirname, '../../../../docs/openapi/openapi.yaml');

let swaggerDocument;
try {
  swaggerDocument = YAML.load(openApiPath);
  // Interactive UI + static assets
  router.use('/', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
  // Machine-readable spec for tooling
  router.get('/json', (req, res) => res.json(swaggerDocument));
} catch (err) {
  // Graceful degradation if spec file missing in a partial checkout
  console.warn('[api-gateway] OpenAPI not loaded:', err.message);
  router.get('/', (req, res) => {
    res.status(503).json({ success: false, message: 'OpenAPI spec unavailable' });
  });
}

module.exports = router;
