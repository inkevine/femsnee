/**
 * user-service — user controller
 *
 * Purpose:
 *   Registration (with OTP), profile, passwords, admin user management.
 *
 * Role in microservices:
 *   Sole writer for new users and profile fields; auth-service only reads credentials.
 *
 * Who calls it:
 *   - user.routes.js (via api-gateway /api/users/*)
 *
 * Flow notes:
 * - Registration is two-step: send-otp stores hashed password in registration_otps,
 *   then register verifies OTP before inserting into users.
 * - Email addresses are validated as lowercase-only before reaching this layer.
 * - Admins can disable accounts via setUserStatus (blocks login in auth-service).
 *
 * RBAC:
 *   Route-level permissions in user.routes.js; controller assumes req.user from JWT.
 */

const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { AppError, success } = require('../../../../packages/shared');
const userRepository = require('../repositories/user.repository');
const passwordResetRepository = require('../repositories/passwordReset.repository');
const registrationOtpRepository = require('../repositories/registrationOtp.repository');
const { generateOtpCode, hashOtp, compareOtp, otpExpiresAt } = require('../utils/otp');
const { sendRegistrationOtp, isSmtpConfigured: isOtpSmtpConfigured } = require('../utils/otpMailer');
const { sendPasswordResetEmail } = require('../utils/passwordResetMailer');
const { generateTemporaryPassword } = require('../utils/tempPassword');
const { sendInspectorInviteEmail } = require('../utils/inspectorInviteMailer');

const BCRYPT_ROUNDS = 12;

/**
 * Map DB flags to admin UI status: disabled | invited (inspector not logged in) | active.
 */
function resolveAccountStatus(row) {
  if (!row.is_active) return 'disabled';
  if (row.role === 'inspector' && !row.has_logged_in) return 'invited';
  return 'active';
}

function mapProfile(user) {
  return {
    id: user.id,
    firstName: user.first_name,
    lastName: user.last_name,
    email: user.email,
    role: user.role,
    phone: user.phone,
    createdAt: user.created_at,
    updatedAt: user.updated_at,
  };
}

class UserController {
  /**
   * POST /register/send-otp — validate body, hash password, email 6-digit OTP.
   * Rolls back OTP row if SMTP send fails.
   */
  async sendRegistrationOtp(req, res) {
    const { firstName, lastName, email, password } = req.body;

    if (await userRepository.findByEmail(email)) {
      throw new AppError('Email already registered', 409);
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const code = generateOtpCode();
    const otpHash = await hashOtp(code);

    await registrationOtpRepository.create({
      email,
      otpHash,
      payload: { firstName, lastName, passwordHash },
      expiresAt: otpExpiresAt(),
    });

    try {
      await sendRegistrationOtp(email, code, { firstName });
    } catch (mailErr) {
      await registrationOtpRepository.deleteByEmail(email);
      console.error('[user-service] Failed to send registration OTP:', mailErr.message);
      throw new AppError('Failed to send verification email. Please try again later.', 503);
    }

    const response = {
      message: 'Verification code sent to your email',
      expiresInMinutes: 10,
    };
    if (!isOtpSmtpConfigured() && process.env.NODE_ENV !== 'production') {
      response.devOtp = code;
    }

    return success(res, response);
  }

  /**
   * POST /register — verify OTP then create user from stored payload.
   * Public registrations are always role "user".
   */
  async register(req, res) {
    const { email, otp } = req.body;
    const role = 'user';

    if (await userRepository.findByEmail(email)) {
      throw new AppError('Email already registered', 409);
    }

    const record = await registrationOtpRepository.findByEmail(email);
    if (!record) {
      throw new AppError('No verification code found. Request a new code first.', 400);
    }
    if (registrationOtpRepository.isLocked(record)) {
      throw new AppError('Too many failed attempts. Request a new verification code.', 429);
    }
    if (registrationOtpRepository.isExpired(record)) {
      await registrationOtpRepository.deleteById(record.id);
      throw new AppError('Verification code has expired. Request a new code.', 400);
    }

    const valid = await compareOtp(otp, record.otp_hash);
    if (!valid) {
      await registrationOtpRepository.incrementAttempts(record.id);
      throw new AppError('Invalid verification code', 400);
    }

    const { firstName, lastName, passwordHash } = registrationOtpRepository.parsePayload(record);
    const id = await userRepository.create({ firstName, lastName, email, passwordHash, role });
    await registrationOtpRepository.deleteById(record.id);

    return success(res, { id, firstName, lastName, email, role }, 201);
  }

  /** GET /profile — load user row for authenticated JWT subject */
  async getProfile(req, res) {
    const user = await userRepository.findById(req.user.id);
    if (!user) throw new AppError('User not found', 404);
    return success(res, mapProfile(user));
  }

  /** PUT /profile — partial update of name and phone (COALESCE in SQL) */
  async updateProfile(req, res) {
    await userRepository.updateProfile(req.user.id, req.body);
    return success(res, { message: 'Profile updated successfully' });
  }

  /** PUT /change-password — verify current password then bcrypt hash new one */
  async changePassword(req, res) {
    const { currentPassword, newPassword } = req.body;
    const user = await userRepository.findById(req.user.id);
    if (!user) throw new AppError('User not found', 404);

    const match = await bcrypt.compare(currentPassword, user.password_hash);
    if (!match) throw new AppError('Current password is incorrect', 400);

    const hash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    await userRepository.updatePassword(req.user.id, hash);
    return success(res, { message: 'Password changed successfully' });
  }

  /**
   * POST /forgot-password — create reset token and email link if user exists.
   * Same success message when email unknown (prevent account enumeration).
   */
  async forgotPassword(req, res) {
    const { email } = req.body;
    const user = await userRepository.findByEmail(email);

    if (user) {
      const resetToken = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
      await passwordResetRepository.create(user.id, resetToken, expiresAt);

      const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/$/, '');
      const resetUrl = `${frontendUrl}/reset-password?token=${resetToken}`;

      try {
        await sendPasswordResetEmail(email, resetUrl);
      } catch (mailErr) {
        console.error('[user-service] Failed to send password reset email:', mailErr.message);
        throw new AppError('Failed to send reset email. Please try again later.', 503);
      }

      const payload = { message: 'If the email exists, a reset link has been sent' };
      if (!isOtpSmtpConfigured() && process.env.NODE_ENV !== 'production') {
        payload.resetToken = resetToken;
        payload.resetUrl = resetUrl;
      }

      return success(res, payload);
    }

    return success(res, { message: 'If the email exists, a reset link has been sent' });
  }

  /** POST /reset-password — consume one-time token and update password_hash */
  async resetPassword(req, res) {
    const { token, newPassword } = req.body;
    const record = await passwordResetRepository.findValid(token);
    if (!record) throw new AppError('Invalid or expired reset token', 400);

    const hash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    await userRepository.updatePassword(record.user_id, hash);
    await passwordResetRepository.markUsed(token);
    return success(res, { message: 'Password reset successfully' });
  }

  /** GET /users — admin-only list with accountStatus for inspectors */
  async listUsers(req, res) {
    const rows = await userRepository.findAll();
    return success(
      res,
      rows.map((u) => ({
        id: u.id,
        firstName: u.first_name,
        lastName: u.last_name,
        email: u.email,
        role: u.role,
        isActive: !!u.is_active,
        hasLoggedIn: !!u.has_logged_in,
        accountStatus: resolveAccountStatus(u),
        createdAt: u.created_at,
      }))
    );
  }

  /**
   * POST /users/inspectors/invite — admin creates inspector and emails login credentials.
   * Username is the inspector's email (lowercase). They may change password under Profile.
   */
  async inviteInspector(req, res) {
    const { firstName, lastName, email, phone } = req.body;

    if (await userRepository.findByEmail(email)) {
      throw new AppError('Email already registered', 409);
    }

    const temporaryPassword = generateTemporaryPassword(12);
    const passwordHash = await bcrypt.hash(temporaryPassword, BCRYPT_ROUNDS);

    const id = await userRepository.create({
      firstName,
      lastName,
      email,
      passwordHash,
      role: 'inspector',
      phone: phone || null,
    });

    try {
      await sendInspectorInviteEmail({ email, firstName, temporaryPassword });
    } catch (mailErr) {
      await userRepository.deleteById(id);
      console.error('[user-service] Inspector invite email failed:', mailErr.message);
      throw new AppError('Account created but invitation email failed. Try again.', 503);
    }

    const payload = {
      id,
      firstName,
      lastName,
      email,
      role: 'inspector',
      message: 'Inspector invited. Login credentials were sent by email.',
    };

    if (!isOtpSmtpConfigured() && process.env.NODE_ENV !== 'production') {
      payload.devTemporaryPassword = temporaryPassword;
    }

    return success(res, payload, 201);
  }

  /**
   * PATCH /users/:id/status — admin enable/disable (cannot target self).
   */
  async setUserStatus(req, res) {
    const targetId = parseInt(req.params.id, 10);
    const { isActive } = req.body;

    if (Number.isNaN(targetId)) throw new AppError('Invalid user id', 400);
    if (targetId === req.user.id) {
      throw new AppError('You cannot change your own account status', 400);
    }

    const target = await userRepository.findById(targetId);
    if (!target) throw new AppError('User not found', 404);

    await userRepository.setActiveStatus(targetId, isActive);

    return success(res, {
      id: targetId,
      isActive,
      message: isActive ? 'User enabled successfully' : 'User disabled successfully',
    });
  }
}

module.exports = new UserController();
