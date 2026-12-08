import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { AgentLog } from '../models/index.js';
import { seedDatabase } from '../seed/seed.js';
import { buildRuleBasedSummary } from '../services/gemini.service.js';
import { appendAgentLog, verifyAgentLogChain } from '../services/hashChain.service.js';
import { buildStraightLineRoute, scoreRouteRisk } from '../services/routing.service.js';
import { computeTriageScore } from '../services/triage.service.js';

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

async function loginAs(email) {
  const res = await request(app).post('/api/v1/auth/login').send({
    email,
    password: 'SetuDemo@2026',
  });
  return res.body.accessToken;
}

describe('AI Agent Swarm, Hash Chain, Routing Risk, and Triage', () => {
  it('scores triage priority accurately from vulnerability flags', () => {
    const low = computeTriageScore({ peopleCount: 10, vulnerabilities: {} });
    const high = computeTriageScore({
      peopleCount: 180,
      vulnerabilities: { childrenCount: 10, elderlyCount: 8, medicalUrgent: true, isolated: true },
    });

    expect(high).toBeGreaterThan(low);
    expect(high).toBeGreaterThanOrEqual(80);
  });

  it('scores route risk against active hazards and builds straight-line fallback', () => {
    const route = buildStraightLineRoute([78.45, 17.35], [78.52, 17.4]);
    expect(route.coordinates).toHaveLength(3);
    expect(route.etaMinutes).toBeGreaterThanOrEqual(5);

    const risk = scoreRouteRisk(route.coordinates, [
      {
        active: true,
        severity: 'critical',
        geometry: { type: 'Point', coordinates: [78.485, 17.375] },
      },
    ]);
    expect(risk).toBeGreaterThanOrEqual(75);
  });

  it('generates deterministic rule-based situation summary', () => {
    const summary = buildRuleBasedSummary({
      criticalZones: 2,
      activeHazards: 3,
      pendingNeeds: 4,
      pendingApprovals: 1,
      activeDeliveries: 2,
    });
    expect(summary).toContain('3 active hazard(s)');
    expect(summary).toContain('1 high-value order(s)');
  });

  it('maintains SHA-256 hash chain integrity and detects tampering', async () => {
    await appendAgentLog({
      agent: 'WeatherSentinel',
      action: 'POLL',
      reasoning: 'Checked Open-Meteo for Hyderabad.',
    });
    const second = await appendAgentLog({
      agent: 'RoutePlanner',
      action: 'ROUTE',
      reasoning: 'Computed safe route avoiding Musi bridge.',
    });

    const validResult = await verifyAgentLogChain();
    expect(validResult.valid).toBe(true);
    expect(validResult.totalEntries).toBe(2);

    // Tamper with second entry reasoning directly in DB
    await AgentLog.findByIdAndUpdate(second._id, { reasoning: 'TAMPERED' });

    const tamperedResult = await verifyAgentLogChain();
    expect(tamperedResult.valid).toBe(false);
    expect(tamperedResult.reason).toMatch(/tampering/i);
  });

  it('runs simulator scenario, executes swarm cycle, and exposes equity/preposition analytics', async () => {
    await seedDatabase({ nodeEnv: 'test' });
    const coordToken = await loginAs('coordinator@setu.local');

    const simRes = await request(app)
      .post('/api/v1/simulator/scenario')
      .set('Authorization', `Bearer ${coordToken}`)
      .send({ scenario: 'bridge_closure', coordinates: [78.488, 17.378] });

    expect(simRes.status).toBe(200);
    expect(simRes.body.data.scenario).toBe('bridge_closure');
    expect(simRes.body.data.cycleResult.summary.summary).toBeTruthy();

    const verifyRes = await request(app)
      .get('/api/v1/agents/verify-chain')
      .set('Authorization', `Bearer ${coordToken}`);
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.valid).toBe(true);
    expect(verifyRes.body.data.totalEntries).toBeGreaterThanOrEqual(1);

    const equityRes = await request(app)
      .get('/api/v1/analytics/equity')
      .set('Authorization', `Bearer ${coordToken}`);
    expect(equityRes.status).toBe(200);
    expect(equityRes.body.data.zones).toHaveLength(6);

    const prepRes = await request(app)
      .get('/api/v1/analytics/preposition')
      .set('Authorization', `Bearer ${coordToken}`);
    expect(prepRes.status).toBe(200);
    expect(prepRes.body.data.suggestions.length).toBeGreaterThanOrEqual(1);
  });
});
