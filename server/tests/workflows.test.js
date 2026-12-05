import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { DEMO_PASSWORD, seedDatabase } from '../src/seeds/seedData.js';
import { Donation } from '../src/models/Donation.js';
import { User } from '../src/models/User.js';
import { CommunityArea } from '../src/models/CommunityArea.js';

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

describe('AnnSetu Phase 3 Security, Database & Core Workflows', () => {
  it('seeds Bhopal demo dataset idempotently without duplicates', async () => {
    const firstCounts = {
      users: await User.countDocuments(),
      areas: await CommunityArea.countDocuments(),
      donations: await Donation.countDocuments(),
    };
    assert.equal(firstCounts.users, 7);
    assert.equal(firstCounts.areas, 3);
    assert.equal(firstCounts.donations, 6);

    await seedDatabase();
    const secondCounts = {
      users: await User.countDocuments(),
      areas: await CommunityArea.countDocuments(),
      donations: await Donation.countDocuments(),
    };
    assert.deepEqual(secondCounts, firstCounts);
  });

  it('prevents coordinator escalation, government ID collection, and role/ownership leaks', async () => {
    const escalationRes = await request(app).post('/api/auth/register').send({
      role: 'coordinator',
      name: 'Rogue Coord',
      email: 'rogue@example.com',
      phone: '+91 98111 88888',
      address: 'Bhopal',
      password: 'Password123!',
    });
    assert.equal(escalationRes.status, 400);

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
      address: '10 MP Nagar',
      city: 'Bhopal',
      password: 'Password123!',
    });
    assert.equal(donorRes.status, 201);
    assert.equal(donorRes.body.user.verificationStatus, 'pending');

    const volRes = await request(app).post('/api/auth/register').send({
      role: 'volunteer',
      name: 'Karan Mehta',
      email: 'karan.vol@example.com',
      phone: '+91 98111 00003',
      address: '55 Kolar Road',
      city: 'Bhopal',
      password: 'Password123!',
    });
    assert.equal(volRes.status, 201);

    // Volunteer cannot list /api/donations directly
    const volDonationsRes = await request(app)
      .get('/api/donations')
      .set('Authorization', `Bearer ${volRes.body.token}`);
    assert.equal(volDonationsRes.status, 403);
  });

  it('executes NGO Route atomically and prevents duplicate claims & duplicate task accepts', async () => {
    const donorLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'donor1@annsetu.demo', password: DEMO_PASSWORD });
    const ngo1Login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ngo1@annsetu.demo', password: DEMO_PASSWORD });
    const ngo2Login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ngo2@annsetu.demo', password: DEMO_PASSWORD });
    const vol1Login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'volunteer1@annsetu.demo', password: DEMO_PASSWORD });
    const vol2Login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'volunteer2@annsetu.demo', password: DEMO_PASSWORD });

    // Invalid image URL scheme rejected
    const badImgRes = await request(app)
      .post('/api/donations')
      .set('Authorization', `Bearer ${donorLogin.body.token}`)
      .send({
        foodName: 'Unsafe Image Test',
        description: 'Testing URL validation',
        quantity: 5,
        mealPackets: 10,
        pickupLocation: 'MP Nagar',
        pickupCity: 'Bhopal',
        foodImageUrl: 'javascript:alert(1)',
      });
    assert.equal(badImgRes.status, 400);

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
        pickupLocation: 'Plot 14, MP Nagar Zone II',
        pickupCity: 'Bhopal',
        pickupInstructions: 'Pick up from kitchen dock',
        allergens: ['Dairy'],
      });
    assert.equal(createRes.status, 201);
    const donationId = createRes.body.donation._id;

    // Donor 2 cannot view Donor 1's donation directly
    const donor2Login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'donor2@annsetu.demo', password: DEMO_PASSWORD });
    const crossDonorRead = await request(app)
      .get(`/api/donations/${donationId}`)
      .set('Authorization', `Bearer ${donor2Login.body.token}`);
    assert.equal(crossDonorRead.status, 403);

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

    // Volunteer 1 accepts atomically
    const accept1 = await request(app)
      .patch(`/api/tasks/${taskId}/accept`)
      .set('Authorization', `Bearer ${vol1Login.body.token}`);
    assert.equal(accept1.status, 200);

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

    const deliverRes = await request(app)
      .patch(`/api/tasks/${taskId}/status`)
      .set('Authorization', `Bearer ${vol1Login.body.token}`)
      .send({ status: 'delivered', packetsDelivered: 90, deliveryNotes: 'Delivered cleanly' });
    assert.equal(deliverRes.status, 200);
    assert.equal(deliverRes.body.task.status, 'delivered');
  });

  it('prevents expired food claims and enforces authorized Community Route approval', async () => {
    const donorLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'donor2@annsetu.demo', password: DEMO_PASSWORD });
    const ngoLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ngo1@annsetu.demo', password: DEMO_PASSWORD });
    const coordLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'coordinator@annsetu.demo', password: DEMO_PASSWORD });
    const volLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'volunteer1@annsetu.demo', password: DEMO_PASSWORD });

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
        address: 'VIP Road, Kohefiza',
        coordinates: { type: 'Point', coordinates: [77.3865, 23.2599] },
      },
      pickupCity: 'Bhopal',
    });

    const expiredClaimRes = await request(app)
      .patch(`/api/donations/${expiredDonation._id}/claim`)
      .set('Authorization', `Bearer ${ngoLogin.body.token}`);
    assert.equal(expiredClaimRes.status, 400);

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
        pickupLocation: 'VIP Road, Kohefiza',
        pickupCity: 'Bhopal',
        pickupInstructions: 'Call banquet supervisor',
        allergens: ['Gluten'],
      });
    assert.equal(createRes.status, 201);
    const donationId = createRes.body.donation._id;

    // Non-coordinator cannot approve community distribution
    const unauthApprove = await request(app)
      .post(`/api/donations/${donationId}/community-distribution`)
      .set('Authorization', `Bearer ${ngoLogin.body.token}`)
      .send({ communityAreaId: '000000000000000000000000' });
    assert.equal(unauthApprove.status, 403);

    const declineRes = await request(app)
      .patch(`/api/donations/${donationId}/decline`)
      .set('Authorization', `Bearer ${ngoLogin.body.token}`)
      .send({ reason: 'Cold storage full', escalateToCommunity: true });
    assert.equal(declineRes.status, 200);
    assert.equal(declineRes.body.donation.status, 'ngo_declined');
    assert.equal(declineRes.body.donation.routeType, 'unassigned');

    const suggestedRes = await request(app)
      .get(`/api/donations/${donationId}/suggested-destinations`)
      .set('Authorization', `Bearer ${coordLogin.body.token}`);
    assert.equal(suggestedRes.status, 200);
    assert.ok(suggestedRes.body.communityAreas.length >= 3);

    const chosenAreaId = suggestedRes.body.communityAreas[0]._id;
    const approveRes = await request(app)
      .post(`/api/donations/${donationId}/community-distribution`)
      .set('Authorization', `Bearer ${coordLogin.body.token}`)
      .send({ communityAreaId: chosenAreaId });
    assert.equal(approveRes.status, 200);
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
  });

  it('protects personal info on public location and stats endpoints', async () => {
    const [healthRes, statsRes, ngosRes, commRes, nearbyRes] = await Promise.all([
      request(app).get('/api/health'),
      request(app).get('/api/dashboard/stats'),
      request(app).get('/api/locations/ngos'),
      request(app).get('/api/locations/communities'),
      request(app).get('/api/locations/nearby?lng=77.4126&lat=23.2599&maxDistanceKm=25'),
    ]);

    assert.equal(healthRes.status, 200);
    assert.equal(statsRes.status, 200);
    assert.equal(statsRes.body.recentDeliveries[0]?.assignedVolunteer, undefined);

    assert.equal(ngosRes.status, 200);
    assert.ok(ngosRes.body.ngos.length >= 2);
    assert.equal(ngosRes.body.ngos[0].phone, undefined);
    assert.equal(ngosRes.body.ngos[0].contact, undefined);

    assert.equal(commRes.status, 200);
    assert.ok(commRes.body.communityAreas.length >= 3);
    assert.equal(commRes.body.communityAreas[0].localPointOfContact, undefined);

    assert.equal(nearbyRes.status, 200);
    assert.ok(Array.isArray(nearbyRes.body.ngos));
    assert.ok(Array.isArray(nearbyRes.body.communityAreas));
    assert.ok(Array.isArray(nearbyRes.body.donorPickups));
  });
});
