import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { seedDatabase } from '../src/seeds/seedData.js';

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

describe('AnnSetu Core Workflows', () => {
  it('registers donor, NGO, and volunteer without collecting raw government IDs', async () => {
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
    assert.equal(donorRes.body.user.role, 'donor');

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
    assert.equal(ngoRes.body.user.organizationName, 'Hope Kitchen Collective');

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
    assert.equal(volRes.body.user.role, 'volunteer');
  });

  it('executes full NGO Route: Donor creates -> NGO claims -> Volunteer collects & delivers', async () => {
    const donorLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'donor@annsetu.org', password: 'Password123!' });
    const ngoLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ngo@annsetu.org', password: 'Password123!' });
    const volLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'volunteer@annsetu.org', password: 'Password123!' });

    const donorToken = donorLogin.body.token;
    const ngoToken = ngoLogin.body.token;
    const volToken = volLogin.body.token;

    const createRes = await request(app)
      .post('/api/donations')
      .set('Authorization', `Bearer ${donorToken}`)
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
    assert.equal(createRes.body.donation.status, 'available');

    const claimRes = await request(app)
      .post(`/api/donations/${donationId}/claim`)
      .set('Authorization', `Bearer ${ngoToken}`);
    assert.equal(claimRes.status, 200);
    assert.equal(claimRes.body.donation.status, 'claimed_by_ngo');
    assert.equal(claimRes.body.donation.routeType, 'ngo_route');
    const taskId = claimRes.body.pickupTask._id;

    const acceptRes = await request(app)
      .post(`/api/tasks/${taskId}/accept`)
      .set('Authorization', `Bearer ${volToken}`);
    assert.equal(acceptRes.status, 200);
    assert.equal(acceptRes.body.task.status, 'accepted');

    const collectRes = await request(app)
      .patch(`/api/tasks/${taskId}/status`)
      .set('Authorization', `Bearer ${volToken}`)
      .send({ status: 'collected' });
    assert.equal(collectRes.status, 200);
    assert.equal(collectRes.body.task.status, 'collected');

    const deliverRes = await request(app)
      .patch(`/api/tasks/${taskId}/status`)
      .set('Authorization', `Bearer ${volToken}`)
      .send({ status: 'delivered', packetsDelivered: 90, deliveryNotes: 'Handed to NGO supervisor' });
    assert.equal(deliverRes.status, 200);
    assert.equal(deliverRes.body.task.status, 'delivered');
  });

  it('executes full Community Route: NGO declines -> suggests areas -> Coordinator approves -> Volunteer delivers', async () => {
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
      .post(`/api/donations/${donationId}/decline`)
      .set('Authorization', `Bearer ${ngoLogin.body.token}`)
      .send({ reason: 'Vehicle unavailable tonight', escalateToCommunity: true });

    assert.equal(declineRes.status, 200);
    assert.equal(declineRes.body.donation.status, 'ngo_declined');
    assert.ok(declineRes.body.donation.suggestedCommunityAreas.length > 0);

    const suggestedAreaId = declineRes.body.donation.suggestedCommunityAreas[0].area._id;

    const approveRes = await request(app)
      .post(`/api/donations/${donationId}/approve-community`)
      .set('Authorization', `Bearer ${coordLogin.body.token}`)
      .send({ communityAreaId: suggestedAreaId });

    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.body.donation.status, 'community_approved');
    assert.equal(approveRes.body.donation.routeType, 'community_route');
    const taskId = approveRes.body.pickupTask._id;

    await request(app)
      .post(`/api/tasks/${taskId}/accept`)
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

  it('supports verificationStatus updates, community area creation, and dashboard overview', async () => {
    const coordLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'coordinator@annsetu.org', password: 'Password123!' });
    const coordToken = coordLogin.body.token;

    const usersRes = await request(app)
      .get('/api/auth/users')
      .set('Authorization', `Bearer ${coordToken}`);
    assert.equal(usersRes.status, 200);
    const pendingNgo = usersRes.body.users.find((u) => u.verificationStatus === 'pending');
    assert.ok(pendingNgo);

    const verifyRes = await request(app)
      .patch(`/api/auth/users/${pendingNgo._id}/verification`)
      .set('Authorization', `Bearer ${coordToken}`)
      .send({ verificationStatus: 'verified', verificationNotes: 'Verified via partner check' });
    assert.equal(verifyRes.status, 200);
    assert.equal(verifyRes.body.user.verificationStatus, 'verified');

    const areaRes = await request(app)
      .post('/api/community-areas')
      .set('Authorization', `Bearer ${coordToken}`)
      .send({
        name: 'Anand Vihar Transit Shelter',
        city: 'New Delhi',
        address: 'ISBT Anand Vihar Gate 1',
        estimatedBeneficiaries: 190,
        priorityLevel: 'high',
      });
    assert.equal(areaRes.status, 201);
    assert.equal(areaRes.body.communityArea.name, 'Anand Vihar Transit Shelter');

    const overviewRes = await request(app).get('/api/dashboard/overview');
    assert.equal(overviewRes.status, 200);
    assert.ok(overviewRes.body.stats.totalMealsRescued > 0);
    assert.ok(overviewRes.body.mapData.communityAreas.length >= 5);
  });
});
