import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { Delivery, Order } from '../models/index.js';
import { seedDatabase } from '../seed/seed.js';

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

describe('Versioned REST APIs and Seed Script', () => {
  it('refuses to run seed in production without --force and seeds demo data otherwise', async () => {
    await expect(seedDatabase({ nodeEnv: 'production', force: false })).rejects.toThrow(
      /Refusing to run seed in production/
    );

    const summary = await seedDatabase({ nodeEnv: 'test' });
    expect(summary.users).toBe(5);
    expect(summary.zones).toBe(6);
    expect(summary.suppliers).toBe(6);
    expect(summary.inventoryItems).toBe(108);
    expect(summary.vehicles).toBe(10);
  });

  it('handles public SOS submissions and rejects honeypot bots', async () => {
    const botRes = await request(app).post('/api/v1/needs/sos').send({
      requesterName: 'Bot',
      location: { type: 'Point', coordinates: [78.48, 17.38] },
      items: [{ category: 'water', name: 'Water', quantity: 10, unit: 'cans' }],
      peopleCount: 5,
      website: 'http://spam.example',
    });
    expect(botRes.status).toBe(400);
    expect(botRes.body.error.code).toBe('BOT_DETECTED');

    const okRes = await request(app).post('/api/v1/needs/sos').send({
      requesterName: 'Musi Flood Family',
      contactPhone: '+91-9849000999',
      location: { type: 'Point', coordinates: [78.487, 17.372] },
      items: [{ category: 'medicine', name: 'First-Aid Kit', quantity: 2, unit: 'kits' }],
      peopleCount: 6,
      vulnerabilities: { childrenCount: 2, elderlyCount: 1, medicalUrgent: true, isolated: true },
    });
    expect(okRes.status).toBe(201);
    expect(okRes.body.data.source).toBe('sos_public');
    expect(okRes.body.data.priorityScore).toBeGreaterThanOrEqual(40);

    const noContact = await request(app).post('/api/v1/needs/sos').send({
      location: { type: 'Point', coordinates: [78.487, 17.372] },
      items: [{ category: 'water', name: 'Water', quantity: 2, unit: 'cans' }],
      peopleCount: 2,
    });
    expect(noContact.status).toBe(400);

    const badPhone = await request(app).post('/api/v1/needs/sos').send({
      contactPhone: 'invalid@@',
      location: { type: 'Point', coordinates: [78.487, 17.372] },
      items: [{ category: 'water', name: 'Water', quantity: 2, unit: 'cans' }],
      peopleCount: 2,
    });
    expect(badPhone.status).toBe(400);

    const phoneOnly = await request(app).post('/api/v1/needs/sos').send({
      contactPhone: '+91 98490-00111',
      location: { type: 'Point', coordinates: [78.487, 17.372] },
      items: [{ category: 'water', name: 'Water', quantity: 2, unit: 'cans' }],
      peopleCount: 2,
    });
    expect(phoneOnly.status).toBe(201);
  });

  it('supports inventory pagination, coldChain filtering, order approval RBAC, and driver PoD', async () => {
    await seedDatabase({ nodeEnv: 'test' });
    const coordToken = await loginAs('coordinator@setu.local');
    const citizenToken = await loginAs('citizen@setu.local');
    const driverToken = await loginAs('driver@setu.local');

    const invRes = await request(app)
      .get('/api/v1/inventory?coldChain=true&limit=5&page=1')
      .set('Authorization', `Bearer ${coordToken}`);
    expect(invRes.status).toBe(200);
    expect(invRes.body.data.length).toBeLessThanOrEqual(5);
    expect(invRes.body.meta.total).toBe(12);
    expect(invRes.body.data.every((item) => item.coldChain === true)).toBe(true);

    const pendingOrder = await Order.findOne({ status: 'pending_approval' });
    expect(pendingOrder).toBeTruthy();

    const forbiddenApprove = await request(app)
      .post(`/api/v1/orders/${pendingOrder._id}/approve`)
      .set('Authorization', `Bearer ${citizenToken}`);
    expect(forbiddenApprove.status).toBe(403);

    const approved = await request(app)
      .post(`/api/v1/orders/${pendingOrder._id}/approve`)
      .set('Authorization', `Bearer ${coordToken}`);
    expect(approved.status).toBe(200);
    expect(approved.body.data.status).toBe('approved');

    const delivery = await Delivery.findOne();
    const pod = await request(app)
      .post(`/api/v1/deliveries/${delivery._id}/pod`)
      .set('Authorization', `Bearer ${driverToken}`)
      .send({
        recipientName: 'Camp Supervisor',
        qrCode: 'SETU-POD-1001',
        syncedFromOffline: true,
      });
    expect(pod.status).toBe(200);
    expect(pod.body.data.status).toBe('delivered');
    expect(pod.body.data.proofOfDelivery.syncedFromOffline).toBe(true);
  });
});
