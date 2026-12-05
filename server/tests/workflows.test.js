import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { seedDatabase } from '../src/seeds/seedData.js';
import { Donation } from '../src/models/Donation.js';

let mongod;
let app;

before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  app = createApp();
  await seedDatabase();
});

after(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

describe('AnnSetu Phase 2 Core API & Workflows', () => {
  it('registers donor, NGO, and volunteer while rejecting government ID fields', async () => {
    const blockedRes = await request(app).post('/api/auth/register').send({
      role: 'volunteer',
      name: 'Blocked User',
      email: 'blocked@example.com',
      phone: '+91 98111 99999',
      address: '10 Park Street',
      password: 'Password123!',
      governmentId: '1234-5678-9012',
    });
    assert.equal(blockedRes.status, 400);

    const donorRes = await request(app).post('/api/auth/register').send({
      role: 'donor',
      name: 'Priya Sharma',
      organizationName: 'Lotus Palace Catering',
      donorType: 'wedding_event',
      email: 'priya.donor@example.com',
      phone: '+91 98111 00001',
      address: '10 MG Road',
      city: 'New Delhi',
      password: 'Password123!',
    });
    assert.equal(donorRes.status, 201);
    assert.equal(donorRes.body.user.verificationStatus, 'pending');

    const ngoRes = await request(app).post('/api/auth/register').send({
      role: 'ngo',
      organizationName: 'Hope Kitchen Collective',
      email: 'hope.ngo@example.com',
      phone: '+91 98111 00002',
      address: '22 Sector 14',
      city: 'New Delhi',
      password: 'Password123!',
    });
    assert.equal(ngoRes.status, 201);

    const volRes = await request(app).post('/api/auth/register').send({
      role: 'volunteer',
      name: 'Karan Mehta',
      email: 'karan.vol@example.com',
      phone: '+91 98111 00003',
      address: '55 Saket',
      city: 'New Delhi',
      password: 'Password123!',
    });
    assert.equal(volRes.status, 201);

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${volRes.body.token}`);
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.user.email, 'karan.vol@example.com');
  });

  it('executes NGO Route atomically and prevents duplicate claims & duplicate task accepts', async () => {
    const donorLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'donor@annsetu.org', password: 'Password123!' });
    const ngo1Login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ngo@annsetu.org', password: 'Password123!' });
    const ngo2Login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'seva@annsetu.org', password: 'Password123!' });
    const vol1Login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'volunteer@annsetu.org', password: 'Password123!' });
    const vol2Login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'karan.vol@example.com', password: 'Password123!' });

    const createRes = await request(app)
      .post('/api/donations')
      .set('Authorization', `Bearer ${donorLogin.body.token}`)
      .send({
        foodName: 'Rajma Chawal Combo',
        description: 'Warm lunch trays packed hygienically',
        category: 'cooked_meals',
        quantity: 25,
        unit: 'kg',
        mealPackets: 90,
        eventType: 'restaurant_daily',
        preparationTime: new Date(Date.now() - 3600000).toISOString(),
        expiryTime: new Date(Date.now() + 4 * 3600000).toISOString(),
        pickupLocation: '14 Janpath Road, Connaught Place',
        pickupCity: 'New Delhi',
        pickupInstructions: 'Pick up from kitchen dock',
        allergens: ['Dairy'],
      });
    assert.equal(createRes.status, 201);
    const donationId = createRes.body.donation._id;

    // Static route: /api/donations/mine
    const mineRes = await request(app)
      .get('/api/donations/mine')
      .set('Authorization', `Bearer ${donorLogin.body.token}`);
    assert.equal(mineRes.status, 200);
    assert.ok(mineRes.body.donations.some((d) => d._id === donationId));

    // NGO 1 claims atomically
    const claim1 = await request(app)
      .patch(`/api/donations/${donationId}/claim`)
      .set('Authorization', `Bearer ${ngo1Login.body.token}`);
    assert.equal(claim1.status, 200);
    assert.equal(claim1.body.donation.status, 'claimed_by_ngo');
    const taskId = claim1.body.pickupTask._id;

    // Duplicate NGO 2 claim is blocked atomically with 409
    const claim2 = await request(app)
      .patch(`/api/donations/${donationId}/claim`)
      .set('Authorization', `Bearer ${ngo2Login.body.token}`);
    assert.equal(claim2.status, 409);

    // Static route: /api/donations/my-claims
    const myClaimsRes = await request(app)
      .get('/api/donations/my-claims')
      .set('Authorization', `Bearer ${ngo1Login.body.token}`);
    assert.equal(myClaimsRes.status, 200);
    assert.ok(myClaimsRes.body.donations.some((d) => d._id === donationId));

    // Volunteer available tasks
    const availTasksRes = await request(app)
      .get('/api/tasks/available')
      .set('Authorization', `Bearer ${vol1Login.body.token}`);
    assert.equal(availTasksRes.status, 200);
    assert.ok(availTasksRes.body.tasks.some((t) => t._id === taskId));

    // Volunteer 1 accepts
    const accept1 = await request(app)
      .patch(`/api/tasks/${taskId}/accept`)
      .set('Authorization', `Bearer ${vol1Login.body.token}`);
    assert.equal(accept1.status, 200);
    assert.equal(accept1.body.task.status, 'accepted');

    // Duplicate Volunteer 2 accept is blocked with 409
    const accept2 = await request(app)
      .patch(`/api/tasks/${taskId}/accept`)
      .set('Authorization', `Bearer ${vol2Login.body.token}`);
    assert.equal(accept2.status, 409);

    // Collected -> Delivered
    const collectRes = await request(app)
      .patch(`/api/tasks/${taskId}/status`)
      .set('Authorization', `Bearer ${vol1Login.body.token}`)
      .send({ status: 'collected' });
    assert.equal(collectRes.status, 200);
    assert.equal(collectRes.body.task.status, 'collected');

    const deliverRes = await request(app)
      .patch(`/api/tasks/${taskId}/status`)
      .set('Authorization', `Bearer ${vol1Login.body.token}`)
      .send({ status: 'delivered', packetsDelivered: 90, deliveryNotes: 'Handed to NGO' });
    assert.equal(deliverRes.status, 200);
    assert.equal(deliverRes.body.task.status, 'delivered');

    const myTasksRes = await request(app)
      .get('/api/tasks/mine')
      .set('Authorization', `Bearer ${vol1Login.body.token}`);
    assert.equal(myTasksRes.status, 200);
    assert.ok(myTasksRes.body.tasks.some((t) => t._id === taskId));
  });

  it('prevents expired food from being claimed and enforces authorized Community Route approval', async () => {
    const donorLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'wedding@annsetu.org', password: 'Password123!' });
    const ngoLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ngo@annsetu.org', password: 'Password123!' });
    const coordLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'coordinator@annsetu.org', password: 'Password123!' });
    const volLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'volunteer@annsetu.org', password: 'Password123!' });

    // Direct expired donation insert to verify expiry guard on claim
    const expiredDonation = await Donation.create({
      donor: donorLogin.body.user._id,
      foodName: 'Expired Pastries',
      description: 'Test expired batch',
      category: 'bakery_dairy',
      quantity: 5,
      unit: 'kg',
      mealPackets: 20,
      eventType: 'household',
      preparationTime: new Date(Date.now() - 8 * 3600000),
      expiryTime: new Date(Date.now() - 60000),
      pickupLocation: {
        address: '10 Park Lane',
        coordinates: { type: 'Point', coordinates: [77.209, 28.6139] },
      },
      pickupCity: 'New Delhi',
    });

    const expiredClaimRes = await request(app)
      .patch(`/api/donations/${expiredDonation._id}/claim`)
      .set('Authorization', `Bearer ${ngoLogin.body.token}`);
    assert.equal(expiredClaimRes.status, 400);

    // Valid donation -> NGO declines -> suggested destinations -> Coordinator approves -> Volunteer delivers
    const createRes = await request(app)
      .post('/api/donations')
      .set('Authorization', `Bearer ${donorLogin.body.token}`)
      .send({
        foodName: 'Puri Sabzi & Halwa Boxes',
        description: 'Surplus event meal boxes ready for community distribution',
        category: 'cooked_meals',
        quantity: 40,
        unit: 'kg',
        mealPackets: 130,
        eventType: 'wedding',
        preparationTime: new Date(Date.now() - 1800000).toISOString(),
        expiryTime: new Date(Date.now() + 5 * 3600000).toISOString(),
        pickupLocation: 'Plot 22, Chattarpur Mandir Road',
        pickupCity: 'New Delhi',
        pickupInstructions: 'Call catering lead on arrival',
        allergens: ['Gluten'],
      });
    assert.equal(createRes.status, 201);
    const donationId = createRes.body.donation._id;

    const declineRes = await request(app)
      .patch(`/api/donations/${donationId}/decline`)
      .set('Authorization', `Bearer ${ngoLogin.body.token}`)
      .send({ reason: 'Cold storage full', escalateToCommunity: true });
    assert.equal(declineRes.status, 200);
    assert.equal(declineRes.body.donation.status, 'ngo_declined');
    assert.equal(declineRes.body.donation.routeType, 'unassigned'); // Never auto-redirected!

    const suggestedRes = await request(app)
      .get(`/api/donations/${donationId}/suggested-destinations`)
      .set('Authorization', `Bearer ${coordLogin.body.token}`);
    assert.equal(suggestedRes.status, 200);
    assert.ok(suggestedRes.body.communityAreas.length > 0);

    const chosenAreaId = suggestedRes.body.communityAreas[0]._id;
    const approveRes = await request(app)
      .post(`/api/donations/${donationId}/community-distribution`)
      .set('Authorization', `Bearer ${coordLogin.body.token}`)
      .send({ communityAreaId: chosenAreaId });
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.body.donation.status, 'community_approved');
    assert.equal(approveRes.body.donation.routeType, 'community_route');

    const taskId = approveRes.body.pickupTask._id;
    await request(app)
      .patch(`/api/tasks/${taskId}/accept`)
      .set('Authorization', `Bearer ${volLogin.body.token}`);
    await request(app)
      .patch(`/api/tasks/${taskId}/status`)
      .set('Authorization', `Bearer ${volLogin.body.token}`)
      .send({ status: 'collected' });
    const deliverRes = await request(app)
      .patch(`/api/tasks/${taskId}/status`)
      .set('Authorization', `Bearer ${volLogin.body.token}`)
      .send({ status: 'delivered', packetsDelivered: 130 });
    assert.equal(deliverRes.status, 200);
    assert.equal(deliverRes.body.task.status, 'delivered');
  });

  it('serves GeoJSON location endpoints, dashboard stats, and health check', async () => {
    const [healthRes, statsRes, ngosRes, commRes, nearbyRes] = await Promise.all([
      request(app).get('/api/health'),
      request(app).get('/api/dashboard/stats'),
      request(app).get('/api/locations/ngos'),
      request(app).get('/api/locations/communities'),
      request(app).get('/api/locations/nearby?lng=77.209&lat=28.6139&maxDistanceKm=30'),
    ]);

    assert.equal(healthRes.status, 200);
    assert.equal(healthRes.body.status, 'ok');
    assert.equal(statsRes.status, 200);
    assert.ok(statsRes.body.stats.totalMealsRescued > 0);
    assert.equal(ngosRes.status, 200);
    assert.ok(ngosRes.body.ngos.length >= 2);
    assert.equal(commRes.status, 200);
    assert.ok(commRes.body.communityAreas.length >= 4);
    assert.equal(nearbyRes.status, 200);
    assert.ok(Array.isArray(nearbyRes.body.ngos));
    assert.ok(Array.isArray(nearbyRes.body.communityAreas));
  });
});
