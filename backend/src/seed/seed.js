import { pathToFileURL } from 'node:url';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import {
  Delivery,
  HazardEvent,
  InventoryItem,
  NeedRequest,
  Notification,
  Order,
  Supplier,
  User,
  Vehicle,
  Zone,
} from '../models/index.js';
import { hashPassword } from '../services/auth.service.js';
import { computeTriageScore } from '../services/triage.service.js';

const DEMO_USERS = [
  { name: 'Aarav Admin', email: 'admin@setu.local', role: 'admin', preferredLocale: 'en' },
  { name: 'Kavya Coordinator', email: 'coordinator@setu.local', role: 'coordinator', preferredLocale: 'te' },
  { name: 'Ramesh Supplier', email: 'supplier@setu.local', role: 'supplier', preferredLocale: 'hi' },
  { name: 'Vikram Driver', email: 'driver@setu.local', role: 'driver', preferredLocale: 'te' },
  { name: 'Meera Citizen', email: 'citizen@setu.local', role: 'citizen', preferredLocale: 'en' },
];

const ZONES_DATA = [
  { name: 'Musi River Basin', code: 'HYD-MUSI', lng: 78.4867, lat: 17.3713, population: 65000, riskLevel: 'critical', floodDepthCm: 110 },
  { name: 'Old City Charminar', code: 'HYD-CHAR', lng: 78.4747, lat: 17.3616, population: 82000, riskLevel: 'high', floodDepthCm: 65 },
  { name: 'Secunderabad Lowlands', code: 'HYD-SECB', lng: 78.4983, lat: 17.4399, population: 54000, riskLevel: 'high', floodDepthCm: 50 },
  { name: 'LB Nagar East', code: 'HYD-LBNR', lng: 78.5522, lat: 17.3457, population: 48000, riskLevel: 'moderate', floodDepthCm: 25 },
  { name: 'Kukatpally Lake Belt', code: 'HYD-KUKT', lng: 78.3996, lat: 17.4948, population: 71000, riskLevel: 'moderate', floodDepthCm: 30 },
  { name: 'Shamshabad Corridor', code: 'HYD-SHAM', lng: 78.4071, lat: 17.2543, population: 31000, riskLevel: 'low', floodDepthCm: 5 },
];

const SUPPLIERS_DATA = [
  { name: 'Deccan Relief Depot', lng: 78.4867, lat: 17.385, categories: ['water', 'food', 'medicine'] },
  { name: 'Telangana MedSupply Hub', lng: 78.4512, lat: 17.4126, categories: ['medicine', 'coldChain', 'power'] },
  { name: 'Secunderabad Logistics Yard', lng: 78.5011, lat: 17.4415, categories: ['shelter', 'power', 'rescue'] },
  { name: 'LB Nagar Food Bank', lng: 78.5489, lat: 17.3492, categories: ['food', 'water'] },
  { name: 'Kukatpally Emergency Stores', lng: 78.402, lat: 17.488, categories: ['water', 'shelter', 'rescue'] },
  { name: 'Shamshabad Air Cargo Depot', lng: 78.415, lat: 17.26, categories: ['medicine', 'power', 'food'] },
];

const ITEM_TEMPLATES = [
  { name: 'Drinking Water 20L Can', category: 'water', unit: 'cans', unitCostInr: 45, coldChain: false },
  { name: 'ORS Hydration Pack', category: 'water', unit: 'boxes', unitCostInr: 180, coldChain: false },
  { name: 'Water Purification Tablets', category: 'water', unit: 'strips', unitCostInr: 120, coldChain: false },
  { name: 'Ready-to-Eat Meal Kit', category: 'food', unit: 'packs', unitCostInr: 95, coldChain: false },
  { name: 'Infant Nutrition Formula', category: 'food', unit: 'tins', unitCostInr: 340, coldChain: false },
  { name: 'High-Protein Biscuit Carton', category: 'food', unit: 'cartons', unitCostInr: 420, coldChain: false },
  { name: 'Insulin Cold-Pack Vial', category: 'medicine', unit: 'vials', unitCostInr: 650, coldChain: true },
  { name: 'Tetanus & Cholera Vaccine', category: 'medicine', unit: 'doses', unitCostInr: 480, coldChain: true },
  { name: 'First-Aid Trauma Kit', category: 'medicine', unit: 'kits', unitCostInr: 890, coldChain: false },
  { name: 'Antibiotic Field Pack', category: 'medicine', unit: 'packs', unitCostInr: 310, coldChain: false },
  { name: 'Waterproof Relief Tent', category: 'shelter', unit: 'tents', unitCostInr: 4200, coldChain: false },
  { name: 'Thermal Emergency Blanket', category: 'shelter', unit: 'units', unitCostInr: 220, coldChain: false },
  { name: 'Tarpaulin Sheet 6x4m', category: 'shelter', unit: 'sheets', unitCostInr: 550, coldChain: false },
  { name: 'Solar Lantern & Charger', category: 'power', unit: 'units', unitCostInr: 1100, coldChain: false },
  { name: 'Portable 2kVA Generator', category: 'power', unit: 'units', unitCostInr: 18500, coldChain: false },
  { name: 'Inflatable Life Jacket', category: 'rescue', unit: 'vests', unitCostInr: 950, coldChain: false },
  { name: 'Rescue Rope & Harness', category: 'rescue', unit: 'sets', unitCostInr: 1450, coldChain: false },
  { name: 'Mosquito Net Treated', category: 'shelter', unit: 'nets', unitCostInr: 260, coldChain: false },
];

function makeSquarePolygon(lng, lat, delta = 0.025) {
  return {
    type: 'Polygon',
    coordinates: [
      [
        [lng - delta, lat - delta],
        [lng + delta, lat - delta],
        [lng + delta, lat + delta],
        [lng - delta, lat + delta],
        [lng - delta, lat - delta],
      ],
    ],
  };
}

/**
 * Seeds Hyderabad/Telangana demo data. Refuses to run in production without --force.
 * @param {{ force?: boolean, nodeEnv?: string }} [options]
 */
export async function seedDatabase({ force = false, nodeEnv = env.NODE_ENV } = {}) {
  if (nodeEnv === 'production' && !force) {
    throw new Error('Refusing to run seed in production without --force flag');
  }

  await Promise.all([
    User.deleteMany({}),
    Zone.deleteMany({}),
    Supplier.deleteMany({}),
    InventoryItem.deleteMany({}),
    Vehicle.deleteMany({}),
    HazardEvent.deleteMany({}),
    NeedRequest.deleteMany({}),
    Order.deleteMany({}),
    Delivery.deleteMany({}),
    Notification.deleteMany({}),
  ]);

  const demoPasswordHash = await hashPassword('SetuDemo@2026');
  const users = await User.insertMany(
    DEMO_USERS.map((u) => ({ ...u, passwordHash: demoPasswordHash }))
  );
  const supplierUser = users.find((u) => u.role === 'supplier');
  const driverUser = users.find((u) => u.role === 'driver');

  const zones = await Zone.insertMany(
    ZONES_DATA.map((z) => ({
      name: z.name,
      code: z.code,
      district: 'Hyderabad',
      geometry: makeSquarePolygon(z.lng, z.lat),
      centroid: { type: 'Point', coordinates: [z.lng, z.lat] },
      population: z.population,
      riskLevel: z.riskLevel,
      floodDepthCm: z.floodDepthCm,
    }))
  );

  const suppliers = await Supplier.insertMany(
    SUPPLIERS_DATA.map((s, idx) => ({
      name: s.name,
      userId: idx === 0 ? supplierUser._id : null,
      contactPhone: `+91-984900010${idx}`,
      contactEmail: `depot${idx + 1}@setu.local`,
      address: `${s.name}, Hyderabad, Telangana`,
      location: { type: 'Point', coordinates: [s.lng, s.lat] },
      isOnline: true,
      categories: s.categories,
    }))
  );

  const inventoryDocs = [];
  const now = Date.now();
  suppliers.forEach((supplier, sIdx) => {
    ITEM_TEMPLATES.forEach((tpl, iIdx) => {
      const expiresSoon = iIdx % 6 === 0;
      inventoryDocs.push({
        supplierId: supplier._id,
        zoneId: zones[sIdx % zones.length]._id,
        name: tpl.name,
        category: tpl.category,
        quantity: 40 + ((sIdx * 17 + iIdx * 13) % 260),
        unit: tpl.unit,
        unitCostInr: tpl.unitCostInr,
        expiryDate:
          tpl.category === 'food' || tpl.category === 'medicine'
            ? new Date(now + (expiresSoon ? 36 : 360) * 3600 * 1000)
            : null,
        coldChain: tpl.coldChain,
        minTempC: tpl.coldChain ? 2 : null,
        maxTempC: tpl.coldChain ? 8 : null,
        currentTempC: tpl.coldChain ? (sIdx === 1 && iIdx === 6 ? 9.4 : 4.2) : null,
        location: supplier.location,
      });
    });
  });
  const inventoryItems = await InventoryItem.insertMany(inventoryDocs);

  const vehicleSpecs = [
    { code: 'TRK-01', type: 'truck', capacityKg: 3000, status: 'available', lng: 78.486, lat: 17.385 },
    { code: 'TRK-02', type: 'truck', capacityKg: 3000, status: 'en_route', lng: 78.495, lat: 17.378 },
    { code: 'TRK-03', type: 'truck', capacityKg: 2500, status: 'available', lng: 78.452, lat: 17.412 },
    { code: 'TRK-04', type: 'truck', capacityKg: 2500, status: 'idle', lng: 78.548, lat: 17.349 },
    { code: 'BOT-01', type: 'boat', capacityKg: 800, status: 'available', lng: 78.481, lat: 17.369 },
    { code: 'BOT-02', type: 'boat', capacityKg: 800, status: 'en_route', lng: 78.474, lat: 17.364 },
    { code: 'BOT-03', type: 'boat', capacityKg: 650, status: 'available', lng: 78.401, lat: 17.493 },
    { code: 'DRN-01', type: 'drone', capacityKg: 25, status: 'available', lng: 78.499, lat: 17.438 },
    { code: 'DRN-02', type: 'drone', capacityKg: 25, status: 'available', lng: 78.414, lat: 17.261 },
    { code: 'TRK-05', type: 'truck', capacityKg: 3500, status: 'available', lng: 78.504, lat: 17.441 },
  ];
  const vehicles = await Vehicle.insertMany(
    vehicleSpecs.map((v, idx) => ({
      code: v.code,
      type: v.type,
      capacityKg: v.capacityKg,
      status: v.status,
      currentLocation: { type: 'Point', coordinates: [v.lng, v.lat] },
      driverId: idx < 3 ? driverUser._id : null,
      speedKmh: v.status === 'en_route' ? 32 : 0,
    }))
  );

  await HazardEvent.insertMany([
    {
      zoneId: zones[0]._id,
      type: 'flood',
      severity: 'critical',
      title: 'Musi River Overflow at Chaderghat',
      description: 'Water level 110cm above road surface; low-lying bridges submerged.',
      geometry: { type: 'Point', coordinates: [78.489, 17.372] },
      source: 'open-meteo',
      metrics: { rainfallMm: 142, windKmh: 38, waterLevelCm: 110 },
    },
    {
      zoneId: zones[1]._id,
      type: 'bridge_closure',
      severity: 'high',
      title: 'Nayapul Bridge Closure',
      description: 'Structural inspection & floodwaters blocking heavy trucks.',
      geometry: { type: 'Point', coordinates: [78.473, 17.368] },
      source: 'manual',
      metrics: { rainfallMm: 95, windKmh: 28, waterLevelCm: 65 },
    },
    {
      zoneId: zones[2]._id,
      type: 'power_outage',
      severity: 'high',
      title: 'Secunderabad Substation Trip',
      description: 'Backup generators required for medical cold-chain.',
      geometry: { type: 'Point', coordinates: [78.498, 17.44] },
      source: 'manual',
      metrics: { rainfallMm: 64, windKmh: 42, waterLevelCm: 50 },
    },
  ]);

  const rawNeeds = [
    {
      zoneId: zones[0]._id,
      requesterName: 'Chaderghat Relief Camp',
      contactPhone: '+91-9849111001',
      location: { type: 'Point', coordinates: [78.49, 17.372] },
      items: [
        { category: 'water', name: 'Drinking Water 20L Can', quantity: 120, unit: 'cans' },
        { category: 'medicine', name: 'Insulin Cold-Pack Vial', quantity: 30, unit: 'vials' },
      ],
      peopleCount: 240,
      vulnerabilities: { childrenCount: 45, elderlyCount: 32, medicalUrgent: true, isolated: true },
      status: 'triaged',
      source: 'seed',
    },
    {
      zoneId: zones[1]._id,
      requesterName: 'Charminar Community Shelter',
      contactPhone: '+91-9849111002',
      location: { type: 'Point', coordinates: [78.475, 17.362] },
      items: [{ category: 'food', name: 'Ready-to-Eat Meal Kit', quantity: 300, unit: 'packs' }],
      peopleCount: 180,
      vulnerabilities: { childrenCount: 30, elderlyCount: 20, medicalUrgent: false, isolated: false },
      status: 'triaged',
      source: 'seed',
    },
    {
      zoneId: zones[2]._id,
      requesterName: 'Begumpet Clinic Post',
      contactPhone: '+91-9849111003',
      location: { type: 'Point', coordinates: [78.465, 17.442] },
      items: [{ category: 'power', name: 'Portable 2kVA Generator', quantity: 3, unit: 'units' }],
      peopleCount: 65,
      vulnerabilities: { childrenCount: 8, elderlyCount: 18, medicalUrgent: true, isolated: false },
      status: 'pending',
      source: 'seed',
    },
  ];

  const needs = await NeedRequest.insertMany(
    rawNeeds.map((n) => ({ ...n, priorityScore: computeTriageScore(n) }))
  );

  const highValueOrder = await Order.create({
    needRequestId: needs[2]._id,
    supplierId: suppliers[2]._id,
    zoneId: zones[2]._id,
    items: [
      {
        inventoryItemId: inventoryItems[14]._id,
        name: 'Portable 2kVA Generator',
        category: 'power',
        quantity: 3,
        unit: 'units',
        unitCostInr: 18500,
      },
    ],
    totalCostInr: 55500,
    requiresApproval: true,
    status: 'pending_approval',
    createdByAgent: true,
  });

  const approvedOrder = await Order.create({
    needRequestId: needs[0]._id,
    supplierId: suppliers[0]._id,
    zoneId: zones[0]._id,
    items: [
      {
        inventoryItemId: inventoryItems[0]._id,
        name: 'Drinking Water 20L Can',
        category: 'water',
        quantity: 120,
        unit: 'cans',
        unitCostInr: 45,
      },
    ],
    totalCostInr: 5400,
    requiresApproval: false,
    status: 'dispatched',
    createdByAgent: true,
  });

  await Delivery.create({
    orderId: approvedOrder._id,
    vehicleId: vehicles[1]._id,
    driverId: driverUser._id,
    origin: suppliers[0].location,
    destination: needs[0].location,
    route: {
      type: 'LineString',
      coordinates: [suppliers[0].location.coordinates, [78.488, 17.378], needs[0].location.coordinates],
    },
    routeRiskScore: 22,
    etaMinutes: 16,
    status: 'in_transit',
  });

  await Notification.create({
    role: 'coordinator',
    severity: 'warning',
    title: 'High-value order awaiting approval',
    message: `Order ${highValueOrder._id} (INR 55,500) exceeds threshold and requires coordinator approval.`,
  });

  logger.info('Database seeded', {
    users: users.length,
    zones: zones.length,
    suppliers: suppliers.length,
    inventoryItems: inventoryItems.length,
    vehicles: vehicles.length,
  });

  return {
    users: users.length,
    zones: zones.length,
    suppliers: suppliers.length,
    inventoryItems: inventoryItems.length,
    vehicles: vehicles.length,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const force = process.argv.includes('--force');
  connectDB()
    .then(() => seedDatabase({ force }))
    .then(() => disconnectDB())
    .then(() => process.exit(0))
    .catch((err) => {
      logger.error('Seed failed', { error: err.message });
      process.exit(1);
    });
}
