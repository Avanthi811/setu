import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { getCsrfCookieOptions } from '../middleware/csrf.js';
import { AppError } from '../middleware/errorHandler.js';
import { RefreshToken, User } from '../models/index.js';
import { recordSecurityEvent } from '../services/audit.service.js';
import {
  createRefreshTokenSession,
  generateTotpQrDataUrl,
  generateTotpSetup,
  hashPassword,
  hashToken,
  LOCK_DURATION_MS,
  MAX_FAILED_ATTEMPTS,
  REFRESH_TOKEN_TTL_MS,
  revokeTokenFamily,
  signAccessToken,
  verifyPassword,
  verifyRefreshToken,
  verifyTotpCode,
} from '../services/auth.service.js';

function getCookieOptions(maxAge) {
  return {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge,
  };
}

function setAuthCookies(res, accessToken, refreshToken) {
  const csrfToken = crypto.randomBytes(32).toString('hex');
  res.cookie('setu_access', accessToken, getCookieOptions(15 * 60 * 1000));
  res.cookie('setu_refresh', refreshToken, getCookieOptions(REFRESH_TOKEN_TTL_MS));
  res.cookie('setu_csrf', csrfToken, getCsrfCookieOptions());
  return csrfToken;
}

function clearAuthCookies(res) {
  res.clearCookie('setu_access', { path: '/' });
  res.clearCookie('setu_refresh', { path: '/' });
  res.clearCookie('setu_csrf', { path: '/' });
}

function sanitizeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone,
    preferredLocale: user.preferredLocale,
    totpEnabled: user.totpEnabled,
  };
}

export async function register(req, res, next) {
  try {
    const { name, email, password, role, phone, preferredLocale } = req.body;

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return next(new AppError('Email is already registered', 409, 'EMAIL_EXISTS'));
    }

    const passwordHash = await hashPassword(password);
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      passwordHash,
      role,
      phone,
      preferredLocale,
    });

    const accessToken = signAccessToken(user);
    const { rawToken } = await createRefreshTokenSession(user);
    const csrfToken = setAuthCookies(res, accessToken, rawToken);

    await recordSecurityEvent({
      event: 'REGISTER',
      userId: user._id,
      email: user.email,
      req,
      success: true,
      details: { role: user.role },
    });

    return res.status(201).json({
      user: sanitizeUser(user),
      accessToken,
      csrfToken,
    });
  } catch (err) {
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password, totpCode } = req.body;
    const normalizedEmail = email.toLowerCase();

    const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash +totpSecret');
    if (!user || !user.isActive) {
      await recordSecurityEvent({
        event: 'LOGIN_FAILED',
        email: normalizedEmail,
        req,
        success: false,
        details: { reason: 'user_not_found' },
      });
      return next(new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS'));
    }

    if (user.lockUntil && user.lockUntil > new Date()) {
      await recordSecurityEvent({
        event: 'LOGIN_FAILED',
        userId: user._id,
        email: user.email,
        req,
        success: false,
        details: { reason: 'account_locked' },
      });
      return next(
        new AppError('Account temporarily locked due to failed login attempts', 423, 'ACCOUNT_LOCKED')
      );
    }

    const passwordOk = await verifyPassword(user.passwordHash, password);
    if (!passwordOk) {
      user.failedLoginAttempts += 1;
      let event = 'LOGIN_FAILED';
      if (user.failedLoginAttempts >= MAX_FAILED_ATTEMPTS) {
        user.lockUntil = new Date(Date.now() + LOCK_DURATION_MS);
        event = 'ACCOUNT_LOCKED';
      }
      await user.save();

      await recordSecurityEvent({
        event,
        userId: user._id,
        email: user.email,
        req,
        success: false,
        details: { attempts: user.failedLoginAttempts },
      });

      return next(
        new AppError(
          event === 'ACCOUNT_LOCKED'
            ? 'Account locked after 5 failed attempts'
            : 'Invalid email or password',
          event === 'ACCOUNT_LOCKED' ? 423 : 401,
          event === 'ACCOUNT_LOCKED' ? 'ACCOUNT_LOCKED' : 'INVALID_CREDENTIALS'
        )
      );
    }

    if (user.totpEnabled) {
      if (!totpCode) {
        return next(new AppError('Two-factor authentication code required', 401, 'TOTP_REQUIRED'));
      }
      if (!verifyTotpCode(user.totpSecret, totpCode)) {
        await recordSecurityEvent({
          event: 'LOGIN_FAILED',
          userId: user._id,
          email: user.email,
          req,
          success: false,
          details: { reason: 'invalid_totp' },
        });
        return next(new AppError('Invalid two-factor authentication code', 401, 'INVALID_TOTP'));
      }
    }

    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    await user.save();

    const accessToken = signAccessToken(user);
    const { rawToken } = await createRefreshTokenSession(user);
    const csrfToken = setAuthCookies(res, accessToken, rawToken);

    await recordSecurityEvent({
      event: 'LOGIN_SUCCESS',
      userId: user._id,
      email: user.email,
      req,
      success: true,
    });

    return res.status(200).json({
      user: sanitizeUser(user),
      accessToken,
      csrfToken,
    });
  } catch (err) {
    return next(err);
  }
}

export async function refresh(req, res, next) {
  try {
    const rawToken = req.cookies?.setu_refresh;
    if (!rawToken) {
      return next(new AppError('Refresh token missing', 401, 'UNAUTHORIZED'));
    }

    let payload;
    try {
      payload = verifyRefreshToken(rawToken);
    } catch {
      clearAuthCookies(res);
      return next(new AppError('Invalid or expired refresh token', 401, 'INVALID_REFRESH_TOKEN'));
    }

    const tokenHash = hashToken(rawToken);
    const stored = await RefreshToken.findOne({ tokenHash });

    if (!stored || stored.revokedAt) {
      await revokeTokenFamily(payload.familyId);
      clearAuthCookies(res);
      await recordSecurityEvent({
        event: 'REFRESH_TOKEN_REUSE',
        userId: payload.sub,
        req,
        success: false,
        details: { familyId: payload.familyId },
      });
      return next(new AppError('Refresh token reuse detected', 401, 'TOKEN_REUSE_DETECTED'));
    }

    const user = await User.findById(payload.sub);
    if (!user || !user.isActive) {
      await revokeTokenFamily(payload.familyId);
      clearAuthCookies(res);
      return next(new AppError('Account inactive or not found', 401, 'UNAUTHORIZED'));
    }

    const nextSession = await createRefreshTokenSession(user, stored.familyId);
    stored.revokedAt = new Date();
    stored.replacedByHash = nextSession.tokenHash;
    await stored.save();

    const accessToken = signAccessToken(user);
    const csrfToken = setAuthCookies(res, accessToken, nextSession.rawToken);

    await recordSecurityEvent({
      event: 'REFRESH_SUCCESS',
      userId: user._id,
      email: user.email,
      req,
      success: true,
    });

    return res.status(200).json({
      user: sanitizeUser(user),
      accessToken,
      csrfToken,
    });
  } catch (err) {
    return next(err);
  }
}

export async function logout(req, res, next) {
  try {
    const rawToken = req.cookies?.setu_refresh;
    let userId = req.user?._id || null;

    if (rawToken) {
      const stored = await RefreshToken.findOne({ tokenHash: hashToken(rawToken) });
      if (stored) {
        userId = stored.userId;
        await revokeTokenFamily(stored.familyId);
      }
    }

    clearAuthCookies(res);
    await recordSecurityEvent({
      event: 'LOGOUT',
      userId,
      req,
      success: true,
    });

    return res.status(200).json({ message: 'Logged out' });
  } catch (err) {
    return next(err);
  }
}

export function me(req, res) {
  res.status(200).json({ user: sanitizeUser(req.user) });
}

export async function setup2FA(req, res, next) {
  try {
    const { secret, otpauthUrl } = generateTotpSetup(req.user.email);
    const qrDataUrl = await generateTotpQrDataUrl(otpauthUrl);

    await User.findByIdAndUpdate(req.user._id, {
      totpSecret: secret,
      totpEnabled: false,
    });

    return res.status(200).json({ qrDataUrl, secret });
  } catch (err) {
    return next(err);
  }
}

export async function verify2FA(req, res, next) {
  try {
    const { totpCode } = req.body;
    const user = await User.findById(req.user._id).select('+totpSecret');
    if (!user?.totpSecret) {
      return next(new AppError('2FA setup has not been initiated', 400, 'TOTP_NOT_INITIALIZED'));
    }

    if (!verifyTotpCode(user.totpSecret, totpCode)) {
      return next(new AppError('Invalid two-factor authentication code', 401, 'INVALID_TOTP'));
    }

    user.totpEnabled = true;
    await user.save();

    await recordSecurityEvent({
      event: 'TOTP_ENABLED',
      userId: user._id,
      email: user.email,
      req,
      success: true,
    });

    return res.status(200).json({ totpEnabled: true });
  } catch (err) {
    return next(err);
  }
}
