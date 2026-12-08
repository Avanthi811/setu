import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { generateSync } from 'otplib';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { RefreshToken, SecurityAuditLog, User } from '../models/index.js';
import { hashPassword, isStrongPassword, verifyPassword } from '../services/auth.service.js';

let mongoServer;
let app;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  app = createApp();
}, 60000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

beforeEach(async () => {
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((c) => c.deleteMany({})));
});

function extractCookie(setCookieHeaders, name) {
  const match = (setCookieHeaders || []).find((c) => c.startsWith(`${name}=`));
  if (!match) return '';
  return match.split(';')[0].slice(name.length + 1);
}

describe('Auth, RBAC, 2FA, and Security Middleware', () => {
  it('validates password strength and hashes with Argon2', async () => {
    expect(isStrongPassword('weak')).toBe(false);
    expect(isStrongPassword('NoSpecial1')).toBe(false);
    expect(isStrongPassword('Strong@123')).toBe(true);

    const hash = await hashPassword('Strong@123');
    expect(hash).toMatch(/^\$argon2/);
    expect(await verifyPassword(hash, 'Strong@123')).toBe(true);
    expect(await verifyPassword(hash, 'Wrong@123')).toBe(false);
  });

  it('registers a user, enforces strong password, and blocks self-assigning admin role', async () => {
    const weakRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Test Citizen',
      email: 'citizen@setu.test',
      password: '123',
    });
    expect(weakRes.status).toBe(400);
    expect(weakRes.body.error.code).toBe('VALIDATION_ERROR');

    const adminAttempt = await request(app).post('/api/v1/auth/register').send({
      name: 'Sneaky User',
      email: 'sneaky@setu.test',
      password: 'Password@123',
      role: 'admin',
    });
    expect(adminAttempt.status).toBe(400);

    const okRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Test Citizen',
      email: 'citizen@setu.test',
      password: 'Password@123',
      role: 'citizen',
    });
    expect(okRes.status).toBe(201);
    expect(okRes.body.user.role).toBe('citizen');
    expect(okRes.body.accessToken).toBeTruthy();
    expect(extractCookie(okRes.headers['set-cookie'], 'setu_refresh')).toBeTruthy();
  });

  it('locks account after 5 failed login attempts and logs audit events', async () => {
    await request(app).post('/api/v1/auth/register').send({
      name: 'Lock Test',
      email: 'lock@setu.test',
      password: 'Password@123',
    });

    for (let i = 0; i < 4; i++) {
      const res = await request(app).post('/api/v1/auth/login').send({
        email: 'lock@setu.test',
        password: 'WrongPassword@1',
      });
      expect(res.status).toBe(401);
    }

    const fifth = await request(app).post('/api/v1/auth/login').send({
      email: 'lock@setu.test',
      password: 'WrongPassword@1',
    });
    expect(fifth.status).toBe(423);
    expect(fifth.body.error.code).toBe('ACCOUNT_LOCKED');

    const audit = await SecurityAuditLog.findOne({ email: 'lock@setu.test', event: 'ACCOUNT_LOCKED' });
    expect(audit).toBeTruthy();
  });

  it('enforces CSRF on cookie-backed refresh and revokes token family on reuse', async () => {
    const reg = await request(app).post('/api/v1/auth/register').send({
      name: 'Refresh User',
      email: 'refresh@setu.test',
      password: 'Password@123',
    });
    const cookies1 = reg.headers['set-cookie'];
    const csrf1 = extractCookie(cookies1, 'setu_csrf');
    const refresh1 = extractCookie(cookies1, 'setu_refresh');

    const noCsrf = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', [`setu_refresh=${refresh1}`, `setu_csrf=${csrf1}`]);
    expect(noCsrf.status).toBe(403);
    expect(noCsrf.body.error.code).toBe('CSRF_INVALID');

    const rotated = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', [`setu_refresh=${refresh1}`, `setu_csrf=${csrf1}`])
      .set('x-csrf-token', csrf1);
    expect(rotated.status).toBe(200);
    expect(rotated.body.accessToken).toBeTruthy();

    const csrf2 = extractCookie(rotated.headers['set-cookie'], 'setu_csrf');
    // Replay old refresh1 token -> reuse detection revokes entire family
    const replay = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', [`setu_refresh=${refresh1}`, `setu_csrf=${csrf2}`])
      .set('x-csrf-token', csrf2);
    expect(replay.status).toBe(401);
    expect(replay.body.error.code).toBe('TOKEN_REUSE_DETECTED');

    const activeTokens = await RefreshToken.find({ revokedAt: null });
    expect(activeTokens).toHaveLength(0);
  });

  it('enforces RBAC and supports TOTP 2FA setup and login for coordinators', async () => {
    const citizenReg = await request(app).post('/api/v1/auth/register').send({
      name: 'Citizen',
      email: 'c@setu.test',
      password: 'Password@123',
    });
    const denied = await request(app)
      .post('/api/v1/auth/2fa/setup')
      .set('Authorization', `Bearer ${citizenReg.body.accessToken}`);
    expect(denied.status).toBe(403);

    const passwordHash = await hashPassword('Coord@1234');
    await User.create({
      name: 'Coordinator',
      email: 'coord@setu.test',
      passwordHash,
      role: 'coordinator',
    });

    const login1 = await request(app).post('/api/v1/auth/login').send({
      email: 'coord@setu.test',
      password: 'Coord@1234',
    });
    expect(login1.status).toBe(200);

    const setup = await request(app)
      .post('/api/v1/auth/2fa/setup')
      .set('Authorization', `Bearer ${login1.body.accessToken}`);
    expect(setup.status).toBe(200);
    expect(setup.body.qrDataUrl).toMatch(/^data:image\/png;base64,/);

    const totpCode = generateSync({ secret: setup.body.secret });
    const verify = await request(app)
      .post('/api/v1/auth/2fa/verify')
      .set('Authorization', `Bearer ${login1.body.accessToken}`)
      .send({ totpCode });
    expect(verify.status).toBe(200);
    expect(verify.body.totpEnabled).toBe(true);

    const missingTotpLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'coord@setu.test',
      password: 'Coord@1234',
    });
    expect(missingTotpLogin.status).toBe(401);
    expect(missingTotpLogin.body.error.code).toBe('TOTP_REQUIRED');

    const validTotpLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'coord@setu.test',
      password: 'Coord@1234',
      totpCode: generateSync({ secret: setup.body.secret }),
    });
    expect(validTotpLogin.status).toBe(200);
    expect(validTotpLogin.body.accessToken).toBeTruthy();
  });
});
