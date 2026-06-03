/**
 * auth-service — authentication controller
 *
 * Purpose:
 *   Implements login, logout, access-token validation, and refresh-token rotation.
 *   Bridges HTTP requests to user/refreshToken repositories and shared JWT helpers.
 *
 * Role in microservices:
 *   Sole issuer of access tokens carrying { id, email, role } for RBAC downstream.
 *
 * Who calls it:
 *   - auth.routes.js (via api-gateway /api/auth/*)
 *   - Frontend stores tokens; other services use authenticate() middleware only
 *
 * Security notes:
 *   - Passwords compared with bcrypt; never returned in responses
 *   - Refresh tokens stored as SHA-256 hashes only
 *   - Inactive users (is_active = 0) cannot login (403)
 */

const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const {
  AppError,
  success,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
} = require('../../../../packages/shared');
const userRepository = require('../repositories/user.repository');
const refreshTokenRepository = require('../repositories/refreshToken.repository');

/**
 * Hash a refresh token string for database lookup (one-way).
 *
 * @param {string} token - Raw JWT refresh token from client
 * @returns {string} Hex SHA-256 digest
 */
function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/**
 * Strip DB column names to API camelCase for the SPA user store.
 *
 * @param {object} user - Row from users table
 */
function mapUserResponse(user) {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    firstName: user.first_name,
    lastName: user.last_name,
  };
}

class AuthController {
  /**
   * POST /login — validate lowercase email + password; return JWT pair.
   *
   * Business flow:
   *   1. Load user by email (includes password_hash)
   *   2. Reject unknown credentials (401) — same message as wrong password
   *   3. Reject deactivated accounts (403)
   *   4. bcrypt.compare password
   *   5. First login: set has_logged_in for invited inspectors
   *   6. Issue access + refresh JWT; persist refresh hash
   *
   * Rejects inactive users (is_active = 0) with 403.
   */
  async login(req, res) {
    const { email, password } = req.body;

    let user;
    try {
      user = await userRepository.findByEmail(email);
    } catch (dbErr) {
      // MySQL down or misconfigured — distinct from invalid credentials
      console.error('[auth-service] database error on login:', dbErr.message);
      throw new AppError(
        'Cannot reach the database. Ensure MySQL is running and run npm run db:setup',
        503
      );
    }

    if (!user) throw new AppError('Invalid email or password', 401);
    if (!user.is_active) throw new AppError('Account is deactivated', 403);

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) throw new AppError('Invalid email or password', 401);

    // Invited inspectors: admin UI shows "Active" after first successful login
    if (!user.has_logged_in) {
      try {
        await userRepository.markLoggedIn(user.id);
      } catch (e) {
        console.error('[auth-service] markLoggedIn failed:', e.message);
      }
    }

    const tokenPayload = { id: user.id, email: user.email, role: user.role };
    const accessToken = signAccessToken(tokenPayload);
    const refreshToken = signRefreshToken({ id: user.id });

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    try {
      await refreshTokenRepository.create(user.id, hashToken(refreshToken), expiresAt);
    } catch (rtErr) {
      console.error('[auth-service] refresh token save failed:', rtErr.message);
      if (rtErr.code === 'ER_NO_SUCH_TABLE') {
        throw new AppError(
          'Database setup incomplete (refresh_tokens table missing). Run: npm run db:setup',
          503
        );
      }
    }

    return success(res, {
      accessToken,
      refreshToken,
      user: mapUserResponse(user),
    });
  }

  /**
   * POST /logout — revoke presented refresh token for req.user.id.
   *
   * Requires authenticate middleware: access token identifies the session owner.
   */
  async logout(req, res) {
    const { refreshToken } = req.body;
    if (refreshToken) {
      await refreshTokenRepository.revoke(req.user.id, hashToken(refreshToken));
    }
    return success(res, { message: 'Logged out successfully' });
  }

  /**
   * POST /validate — verify access JWT without hitting the database.
   *
   * Used when a service or client needs a lightweight validity check.
   */
  validate(req, res) {
    const { token } = req.body;
    if (!token) throw new AppError('Token required', 400);

    const decoded = verifyAccessToken(token);
    if (!decoded) throw new AppError('Invalid or expired token', 401);

    return success(res, { valid: true, user: decoded });
  }

  /**
   * POST /refresh — issue new access token from valid refresh JWT + DB row.
   *
   * Business flow:
   *   1. Verify refresh JWT signature/expiry
   *   2. Confirm hash exists in refresh_tokens and not revoked
   *   3. Confirm user still active in users table
   *   4. Return new access token only (refresh token rotation not implemented)
   */
  async refresh(req, res) {
    const { refreshToken } = req.body;
    if (!refreshToken) throw new AppError('Refresh token required', 400);

    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch {
      throw new AppError('Invalid refresh token', 401);
    }

    const stored = await refreshTokenRepository.findValid(decoded.id, hashToken(refreshToken));
    if (!stored) throw new AppError('Invalid refresh token', 401);

    const user = await userRepository.findActiveById(decoded.id);
    if (!user) throw new AppError('User not found', 401);

    const accessToken = signAccessToken({
      id: user.id,
      email: user.email,
      role: user.role,
    });
    return success(res, { accessToken });
  }
}

module.exports = new AuthController();
