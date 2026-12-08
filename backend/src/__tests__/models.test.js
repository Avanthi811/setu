import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  AgentLog,
  Delivery,
  HazardEvent,
  InventoryItem,
  NeedRequest,
  Notification,
  Order,
  RefreshToken,
  SecurityAuditLog,
  Supplier,
  User,
  Vehicle,
  Zone,
} from '../models/index.js';

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  await Promise.all([
    User.createIndexes(),
    RefreshToken.createIndexes(),
    Supplier.createIndexes(),
    InventoryItem.createIndexes(),
    Vehicle.createIndexes(),
    Zone.createIndexes(),
    HazardEvent.createIndexes(),
    NeedRequest.createIndexes(),
    Order.createIndexes(),
    Delivery.createIndexes(),
    AgentLog.createIndexes(),
    Notification.createIndexes(),
    SecurityAuditLog.createIndexes(),
  ]);
}, 300000);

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

describe('Mongoose models and geospatial indexes', () => {
  it('creates 2dsphere indexes on geospatial models', async () => {
    const [supplierIdx, inventoryIdx, vehicleIdx, zoneIdx, hazardIdx, needIdx, deliveryIdx] =
      await Promise.all([
        Supplier.collection.indexes(),
        InventoryItem.collection.indexes(),
        Vehicle.collection.indexes(),
        Zone.collection.indexes(),
        HazardEvent.collection.indexes(),
        NeedRequest.collection.indexes(),
        Delivery.collection.indexes(),
      ]);

    const has2dsphere = (indexes, field) =>
      indexes.some((idx) => idx.key && idx.key[field] === '2dsphere');

    expect(has2dsphere(supplierIdx, 'location')).toBe(true);
    expect(has2dsphere(inventoryIdx, 'location')).toBe(true);
    expect(has2dsphere(vehicleIdx, 'currentLocation')).toBe(true);
    expect(has2dsphere(zoneIdx, 'geometry')).toBe(true);
    expect(has2dsphere(zoneIdx, 'centroid')).toBe(true);
    expect(has2dsphere(hazardIdx, 'geometry')).toBe(true);
    expect(has2dsphere(needIdx, 'location')).toBe(true);
    expect(has2dsphere(deliveryIdx, 'origin')).toBe(true);
    expect(has2dsphere(deliveryIdx, 'destination')).toBe(true);
  });

  it('persists core domain documents and supports $near geospatial queries', async () => {
    const user = await User.create({
      name: 'Coordinator Test',
      email: 'coord@setu.test',
      passwordHash: 'hashed-value',
      role: 'coordinator',
    });

    const zone = await Zone.create({
      name: 'Musi River Basin',
      code: 'HYD-MUSI',
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [78.45, 17.35],
            [78.52, 17.35],
            [78.52, 17.4],
            [78.45, 17.4],
            [78.45, 17.35],
          ],
        ],
      },
      centroid: { type: 'Point', coordinates: [78.485, 17.375] },
      riskLevel: 'high',
      floodDepthCm: 85,
    });

    const supplier = await Supplier.create({
      name: 'Deccan Relief Depot',
      userId: user._id,
      location: { type: 'Point', coordinates: [78.4867, 17.385] },
      categories: ['water', 'medicine'],
    });

    const item = await InventoryItem.create({
      supplierId: supplier._id,
      zoneId: zone._id,
      name: 'Drinking Water 20L',
      category: 'water',
      quantity: 500,
      unit: 'cans',
      unitCostInr: 40,
      location: { type: 'Point', coordinates: [78.4867, 17.385] },
    });

    const vehicle = await Vehicle.create({
      code: 'TRK-01',
      type: 'truck',
      capacityKg: 2500,
      currentLocation: { type: 'Point', coordinates: [78.48, 17.38] },
      driverId: user._id,
    });

    const need = await NeedRequest.create({
      zoneId: zone._id,
      requesterName: 'Relief Camp A',
      location: { type: 'Point', coordinates: [78.49, 17.37] },
      items: [{ category: 'water', name: 'Drinking Water 20L', quantity: 50, unit: 'cans' }],
      peopleCount: 120,
      priorityScore: 88,
    });

    const order = await Order.create({
      needRequestId: need._id,
      supplierId: supplier._id,
      zoneId: zone._id,
      items: [
        {
          inventoryItemId: item._id,
          name: item.name,
          category: item.category,
          quantity: 50,
          unit: item.unit,
          unitCostInr: item.unitCostInr,
        },
      ],
      totalCostInr: 2000,
      requiresApproval: false,
    });

    const delivery = await Delivery.create({
      orderId: order._id,
      vehicleId: vehicle._id,
      driverId: user._id,
      origin: supplier.location,
      destination: need.location,
      route: {
        type: 'LineString',
        coordinates: [supplier.location.coordinates, need.location.coordinates],
      },
      etaMinutes: 18,
    });

    const nearbySuppliers = await Supplier.find({
      location: {
        $near: {
          $geometry: { type: 'Point', coordinates: [78.485, 17.382] },
          $maxDistance: 5000,
        },
      },
    });

    expect(nearbySuppliers).toHaveLength(1);
    expect(delivery.etaMinutes).toBe(18);

    const log = await AgentLog.create({
      agent: 'Orchestrator',
      action: 'ASSIGN_DELIVERY',
      reasoning: 'Assigned nearest available truck to high-priority water request.',
      prevHash: 'GENESIS',
      hash: 'abc123hash',
    });
    expect(log.agent).toBe('Orchestrator');
  });

  it('enforces unique email on User and unique code on Vehicle', async () => {
    await User.create({
      name: 'First',
      email: 'dup@setu.test',
      passwordHash: 'hash1',
    });
    await expect(
      User.create({
        name: 'Second',
        email: 'dup@setu.test',
        passwordHash: 'hash2',
      })
    ).rejects.toThrow();

    await Vehicle.create({
      code: 'DRN-01',
      type: 'drone',
      capacityKg: 15,
      currentLocation: { type: 'Point', coordinates: [78.48, 17.38] },
    });
    await expect(
      Vehicle.create({
        code: 'DRN-01',
        type: 'drone',
        capacityKg: 15,
        currentLocation: { type: 'Point', coordinates: [78.48, 17.38] },
      })
    ).rejects.toThrow();
  });
});
