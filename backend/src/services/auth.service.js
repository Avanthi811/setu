import crypto from 'node:crypto';
import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import { generateSecret, generateURI, verifySync } from 'otplib';
import QRCode from 'qrcode';
import { env } from '../config/env.js';
import { RefreshToken } from '../models/index.js';

const DEV_ACCESS_FALLBACK = 'setu-dev-access-secret-change-in-prod-32chars';
const DEV_REFRESH_FALLBACK = 'setu-dev-refresh-secret-change-in-prod-32chars';

export const MAX_FAILED_ATTEMPTS = 5;
export const LOCK_DURATION_MS = 15 * 60 * 1000;
export const ACCESS_TOKEN_TTL = '15m';
export const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function getAccessSecret() {
  return env.JWT_ACCESS_SECRET || DEV_ACCESS_FALLBACK;
}

function getRefreshSecret() {
  return env.JWT_REFRESH_SECRET || DEV_REFRESH_FALLBACK;
}

/**
 * Validates password strength (min 8 chars, upper, lower, digit, special char).
 * @param {string} password
 */
export function isStrongPassword(password) {
  if (typeof password !== 'string' || password.length < 8) return false;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasDigit = /\d/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);
  return hasUpper && hasLower && hasDigit && hasSpecial;
}

export async function hashPassword(password) {
  return argon2.hash(password, { type: argon2.argon2id });
}

export async function verifyPassword(hash, password) {
  return argon2.verify(hash, password);
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function signAccessToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      email: user.email,
    },
    getAccessSecret(),
    { expiresIn: ACCESS_TOKEN_TTL }
  );
}

export function verifyAccessToken(token) {
  return jwt.verify(token, getAccessSecret());
}

export function signRefreshToken(user, familyId) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      familyId,
      jti: crypto.randomUUID(),
    },
    getRefreshSecret(),
    { expiresIn: '7d' }
  );
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, getRefreshSecret());
}

export async function createRefreshTokenSession(user, familyId = crypto.randomUUID()) {
  const rawToken = signRefreshToken(user, familyId);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);

  await RefreshToken.create({
    userId: user._id,
    tokenHash,
    familyId,
    expiresAt,
  });

  return { rawToken, tokenHash, familyId, expiresAt };
}

export async function revokeTokenFamily(familyId) {
  await RefreshToken.updateMany(
    { familyId, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );
}

export function generateTotpSetup(email) {
  const secret = generateSecret();
  const otpauthUrl = generateURI({
    issuer: 'Setu',
    label: email,
    secret,
  });
  return { secret, otpauthUrl };
}

export async function generateTotpQrDataUrl(otpauthUrl) {
  return QRCode.toDataURL(otpauthUrl);
}

export function verifyTotpCode(secret, token) {
  if (!secret || !token) return false;
  const result = verifySync({ secret, token: String(token).trim() });
  return Boolean(result?.valid);
}
