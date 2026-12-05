import { fileURLToPath } from 'url';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { CommunityArea } from '../models/CommunityArea.js';
import { Donation } from '../models/Donation.js';
import { PickupTask } from '../models/PickupTask.js';

export const DEMO_PASSWORD = 'Password123!';

export async function seedDatabase() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'Refusing to run demo seed script in production. Do not create default demo/privileged accounts in production.'
    );
  }

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const coordinatorSecret =
    process.env.DEMO_COORDINATOR_PASSWORD ||
    (process.env.NODE_ENV === 'test' ? DEMO_PASSWORD : crypto.randomBytes(24).toString('hex'));
  const coordinatorPasswordHash = await bcrypt.hash(coordinatorSecret, 10);

  const demoUserSpecs = [
    {
      role: 'donor',
      name: 'Rajesh Sharma (Demo)',
      organizationName: 'Bhopal Heritage Spice Hotel (Demo)',
      donorType: 'restaurant_hotel',
      email: 'donor1@annsetu.demo',
      phone: '+91 90000 10001',
      address: 'Plot 14, MP Nagar Zone II',
      city: 'Bhopal',
      coordinates: { type: 'Point', coordinates: [77.4344, 23.2332] },
      verificationStatus: 'pending',
      stats: { donationsCreated: 4, mealsRescued: 160, deliveriesCompleted: 0 },
    },
    {
      role: 'donor',
      name: 'Meera Joshi (Demo)',
      organizationName: 'Lakeview Celebration Lawns (Demo)',
      donorType: 'wedding_event',
      email: 'donor2@annsetu.demo',
      phone: '+91 90000 10002',
      address: 'VIP Road, Kohefiza',
      city: 'Bhopal',
      coordinates: { type: 'Point', coordinates: [77.3865, 23.2599] },
      verificationStatus: 'pending',
      stats: { donationsCreated: 2, mealsRescued: 0, deliveriesCompleted: 0 },
    },
    {
      role: 'ngo',
      name: 'Ananya Kulkarni (Demo)',
      organizationName: 'Bhopal Annakshetra Trust (Demo)',
      email: 'ngo1@annsetu.demo',
      phone: '+91 90000 20001',
      address: 'Sector E-4, Arera Colony',
      city: 'Bhopal',
      coordinates: { type: 'Point', coordinates: [77.4312, 23.2156] },
      verificationStatus: 'pending',
      stats: { donationsCreated: 0, mealsRescued: 160, deliveriesCompleted: 1 },
    },
    {
      role: 'ngo',
      name: 'Vikram Patel (Demo)',
      organizationName: 'Narmada Seva Rasoi (Demo)',
      email: 'ngo2@annsetu.demo',
      phone: '+91 90000 20002',
      address: 'TT Nagar, New Market',
      city: 'Bhopal',
      coordinates: { type: 'Point', coordinates: [77.3991, 23.2367] },
      verificationStatus: 'pending',
      stats: { donationsCreated: 0, mealsRescued: 0, deliveriesCompleted: 0 },
    },
    {
      role: 'volunteer',
      name: 'Aarav Tiwari (Demo)',
      email: 'volunteer1@annsetu.demo',
      phone: '+91 90000 30001',
      address: 'Kolar Road, Sector A',
      city: 'Bhopal',
      coordinates: { type: 'Point', coordinates: [77.4198, 23.1924] },
      verificationStatus: 'pending',
      stats: { donationsCreated: 0, mealsRescued: 160, deliveriesCompleted: 1 },
    },
    {
      role: 'volunteer',
      name: 'Neha Verma (Demo)',
      email: 'volunteer2@annsetu.demo',
      phone: '+91 90000 30002',
      address: 'Bairagarh Main Road',
      city: 'Bhopal',
      coordinates: { type: 'Point', coordinates: [77.3401, 23.2712] },
      verificationStatus: 'pending',
      stats: { donationsCreated: 0, mealsRescued: 0, deliveriesCompleted: 0 },
    },
    {
      role: 'coordinator',
      name: 'Dr. Kavita Deshmukh (Demo Coordinator)',
      organizationName: 'AnnSetu Bhopal Civic Desk (Demo)',
      email: 'coordinator@annsetu.demo',
      phone: '+91 90000 40001',
      address: 'Shamla Hills Civic Center',
      city: 'Bhopal',
      coordinates: { type: 'Point', coordinates: [77.3921, 23.2419] },
      verificationStatus: 'pending',
      stats: { donationsCreated: 0, mealsRescued: 0, deliveriesCompleted: 0 },
    },
  ];

  // Idempotent upsert for demo users (coordinator uses non-default/env password outside tests)
  const users = [];
  for (const spec of demoUserSpecs) {
    const hash = spec.role === 'coordinator' ? coordinatorPasswordHash : passwordHash;
    const user = await User.findOneAndUpdate(
      { email: spec.email },
      { $set: { ...spec, passwordHash: hash } },
      { upsert: true, new: true, runValidators: true }
    );
    users.push(user);
  }

  const [donor1, donor2, ngo1, , volunteer1, , coordinator] = users;

  // Idempotent upsert for 3 illustrative public community distribution areas in Bhopal
  const communitySpecs = [
    {
      name: 'Habibganj Railway Station East Concourse (Illustrative)',
      city: 'Bhopal',
      address: 'Rani Kamalapati Station East Approach Road, Bhopal',
      landmark: 'Public Passenger Concourse Gate 2',
      coordinates: { type: 'Point', coordinates: [77.4389, 23.2295] },
      estimatedBeneficiaries: 210,
      priorityLevel: 'high',
      preferredFoodTypes: ['cooked_meals', 'packaged_food'],
      localPointOfContact: { name: 'Ramesh Pradhan (Demo Hub)', phone: '' },
      totalMealsReceived: 210,
      isActive: true,
    },
    {
      name: 'Nadra Bus Stand Public Shelter Hub (Illustrative)',
      city: 'Bhopal',
      address: 'Hamidia Road Public Transit Plaza, Bhopal',
      landmark: 'North Bus Bay Canopy',
      coordinates: { type: 'Point', coordinates: [77.4052, 23.2665] },
      estimatedBeneficiaries: 175,
      priorityLevel: 'high',
      preferredFoodTypes: ['cooked_meals', 'bakery_dairy', 'fruits_vegetables'],
      localPointOfContact: { name: 'Salma Begum (Demo Hub)', phone: '' },
      totalMealsReceived: 140,
      isActive: true,
    },
    {
      name: 'Shahpura Lakefront Public Distribution Point (Illustrative)',
      city: 'Bhopal',
      address: 'Shahpura Sector B Public Park Gate, Bhopal',
      landmark: 'Opposite Community Recreation Ground',
      coordinates: { type: 'Point', coordinates: [77.4241, 23.2045] },
      estimatedBeneficiaries: 130,
      priorityLevel: 'medium',
      preferredFoodTypes: ['cooked_meals', 'mixed_surplus'],
      localPointOfContact: { name: 'Suresh Yadav (Demo Hub)', phone: '' },
      totalMealsReceived: 95,
      isActive: true,
    },
  ];

  const communityAreas = [];
  for (const spec of communitySpecs) {
    const area = await CommunityArea.findOneAndUpdate(
      { name: spec.name, city: spec.city },
      { $set: spec },
      { upsert: true, new: true, runValidators: true }
    );
    communityAreas.push(area);
  }

  // Clear previously seeded demo donations & tasks by demo donors so relative prep/expiry timestamps stay fresh and idempotent
  const demoDonationIds = await Donation.find({ donor: { $in: [donor1._id, donor2._id] } }).distinct(
    '_id'
  );
  if (demoDonationIds.length > 0) {
    await PickupTask.deleteMany({ donation: { $in: demoDonationIds } });
    await Donation.deleteMany({ _id: { $in: demoDonationIds } });
  }

  const now = Date.now();
  const hours = (h) => new Date(now + h * 60 * 60 * 1000);

  const donations = await Donation.create([
    {
      donor: donor1._id,
      foodName: 'Dal Bafla, Kadhi & Steamed Rice Trays (Demo)',
      description:
        'Freshly prepared surplus buffet trays kept in insulated warmers. Untouched commercial kitchen reserve.',
      category: 'cooked_meals',
      quantity: 28,
      unit: 'kg',
      mealPackets: 85,
      eventType: 'hotel_buffet',
      preparationTime: hours(-1),
      expiryTime: hours(5),
      pickupLocation: {
        address: 'Plot 14, MP Nagar Zone II',
        landmark: 'Service Gate B',
        coordinates: { type: 'Point', coordinates: [77.4344, 23.2332] },
      },
      pickupCity: 'Bhopal',
      pickupInstructions: 'Call duty manager at service entrance.',
      allergens: ['Dairy', 'Gluten'],
      foodImage: {
        url: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=900&q=80',
      },
      routeType: 'unassigned',
      status: 'available',
      statusHistory: [
        {
          status: 'available',
          actor: donor1._id,
          actorRole: 'donor',
          note: 'Demo donation listed in Bhopal',
          timestamp: hours(-0.5),
        },
      ],
    },
    {
      donor: donor2._id,
      foodName: 'Paneer Butter Masala & Tandoori Roti Packs (Demo)',
      description:
        'Hygienically sealed vegetarian reception surplus packed in biodegradable boxes.',
      category: 'cooked_meals',
      quantity: 42,
      unit: 'kg',
      mealPackets: 140,
      eventType: 'wedding',
      preparationTime: hours(-1.5),
      expiryTime: hours(6),
      pickupLocation: {
        address: 'VIP Road, Kohefiza',
        landmark: 'Main Banquet Loading Dock',
        coordinates: { type: 'Point', coordinates: [77.3865, 23.2599] },
      },
      pickupCity: 'Bhopal',
      pickupInstructions: 'Collect from Banquet Supervisor at Gate 1.',
      allergens: ['Dairy', 'Gluten', 'Cashews'],
      foodImage: {
        url: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=900&q=80',
      },
      routeType: 'unassigned',
      status: 'available',
      statusHistory: [
        {
          status: 'available',
          actor: donor2._id,
          actorRole: 'donor',
          note: 'Demo wedding surplus listed in Bhopal',
          timestamp: hours(-0.4),
        },
      ],
    },
    {
      donor: donor1._id,
      foodName: 'Multigrain Sandwiches & Fruit Assortment (Demo)',
      description: 'Same-day bakery and cold-counter surplus packed in clean sealed cartons.',
      category: 'bakery_dairy',
      quantity: 18,
      unit: 'boxes',
      mealPackets: 65,
      eventType: 'restaurant_daily',
      preparationTime: hours(-2),
      expiryTime: hours(8),
      pickupLocation: {
        address: 'Plot 14, MP Nagar Zone II',
        landmark: 'Bakery Counter Bay',
        coordinates: { type: 'Point', coordinates: [77.4344, 23.2332] },
      },
      pickupCity: 'Bhopal',
      pickupInstructions: 'Ask for bakery supervisor.',
      allergens: ['Gluten', 'Dairy'],
      foodImage: {
        url: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=900&q=80',
      },
      routeType: 'ngo_route',
      status: 'claimed_by_ngo',
      claimedByNgo: ngo1._id,
      statusHistory: [
        {
          status: 'available',
          actor: donor1._id,
          actorRole: 'donor',
          note: 'Listed 65 meal packets',
          timestamp: hours(-1.5),
        },
        {
          status: 'claimed_by_ngo',
          actor: ngo1._id,
          actorRole: 'ngo',
          note: 'Claimed by Bhopal Annakshetra Trust (Demo)',
          timestamp: hours(-0.8),
        },
      ],
    },
    {
      donor: donor2._id,
      foodName: 'Wedding Pulao, Chole & Boondi Ladoo Kits (Demo)',
      description:
        'Surplus event meal kits awaiting authorized Coordinator selection of an illustrative community area.',
      category: 'cooked_meals',
      quantity: 55,
      unit: 'kg',
      mealPackets: 180,
      eventType: 'wedding',
      preparationTime: hours(-2),
      expiryTime: hours(5.5),
      pickupLocation: {
        address: 'VIP Road, Kohefiza',
        landmark: 'Kitchen Exit 2',
        coordinates: { type: 'Point', coordinates: [77.3865, 23.2599] },
      },
      pickupCity: 'Bhopal',
      pickupInstructions: 'Coordinator approval required before pickup.',
      allergens: ['Dairy'],
      foodImage: {
        url: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=80',
      },
      routeType: 'unassigned',
      status: 'ngo_declined',
      declinedByNgos: [
        {
          ngo: ngo1._id,
          reason: 'Cold storage capacity reached for evening shift',
          declinedAt: hours(-0.3),
        },
      ],
      suggestedCommunityAreas: [
        { area: communityAreas[1]._id, distanceKm: 2.04 },
        { area: communityAreas[0]._id, distanceKm: 6.33 },
        { area: communityAreas[2]._id, distanceKm: 7.26 },
      ],
      statusHistory: [
        {
          status: 'available',
          actor: donor2._id,
          actorRole: 'donor',
          note: 'Listed 180 meal packets',
          timestamp: hours(-1),
        },
        {
          status: 'ngo_declined',
          actor: ngo1._id,
          actorRole: 'ngo',
          note: 'NGO declined; illustrative Bhopal community areas suggested',
          timestamp: hours(-0.3),
        },
      ],
    },
    {
      donor: donor1._id,
      foodName: 'Poha, Upma & Banana Breakfast Packets (Demo)',
      description: 'Approved for Community Route distribution at Habibganj Railway Station Concourse.',
      category: 'packaged_food',
      quantity: 30,
      unit: 'kg',
      mealPackets: 95,
      eventType: 'corporate_event',
      preparationTime: hours(-1),
      expiryTime: hours(4.5),
      pickupLocation: {
        address: 'Plot 14, MP Nagar Zone II',
        landmark: 'Conference Wing Porch',
        coordinates: { type: 'Point', coordinates: [77.4344, 23.2332] },
      },
      pickupCity: 'Bhopal',
      pickupInstructions: 'Handover ready at main reception.',
      allergens: ['Peanuts'],
      foodImage: {
        url: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=900&q=80',
      },
      routeType: 'community_route',
      status: 'community_approved',
      approvedCommunityArea: communityAreas[0]._id,
      approvedByCoordinator: coordinator._id,
      statusHistory: [
        {
          status: 'available',
          actor: donor1._id,
          actorRole: 'donor',
          note: 'Listed 95 meal packets',
          timestamp: hours(-0.9),
        },
        {
          status: 'community_approved',
          actor: coordinator._id,
          actorRole: 'coordinator',
          note: 'Approved for Habibganj Railway Station East Concourse (Illustrative)',
          timestamp: hours(-0.4),
        },
      ],
    },
    {
      donor: donor1._id,
      foodName: 'Khichdi & Seasonal Sabzi Meal Kits (Demo)',
      description: 'Completed NGO-route distribution record used for dashboard statistics.',
      category: 'cooked_meals',
      quantity: 50,
      unit: 'kg',
      mealPackets: 160,
      eventType: 'hotel_buffet',
      preparationTime: hours(-5),
      expiryTime: hours(2),
      pickupLocation: {
        address: 'Plot 14, MP Nagar Zone II',
        landmark: 'Service Gate B',
        coordinates: { type: 'Point', coordinates: [77.4344, 23.2332] },
      },
      pickupCity: 'Bhopal',
      pickupInstructions: 'Completed delivery.',
      allergens: [],
      foodImage: {
        url: 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=80',
      },
      routeType: 'ngo_route',
      status: 'delivered',
      claimedByNgo: ngo1._id,
      statusHistory: [
        {
          status: 'available',
          actor: donor1._id,
          actorRole: 'donor',
          note: 'Listed 160 meal packets',
          timestamp: hours(-4.8),
        },
        {
          status: 'claimed_by_ngo',
          actor: ngo1._id,
          actorRole: 'ngo',
          note: 'Claimed by Bhopal Annakshetra Trust (Demo)',
          timestamp: hours(-4.2),
        },
        {
          status: 'delivered',
          actor: volunteer1._id,
          actorRole: 'volunteer',
          note: 'Delivered 160 meal packets',
          timestamp: hours(-2.5),
        },
      ],
    },
  ]);

  const pickupTasks = await PickupTask.create([
    {
      donation: donations[2]._id,
      routeType: 'ngo_route',
      destinationType: 'ngo',
      destinationNgo: ngo1._id,
      pickupAddress: donations[2].pickupLocation.address,
      pickupCity: 'Bhopal',
      pickupCoordinates: [77.4344, 23.2332],
      dropoffName: ngo1.organizationName,
      dropoffAddress: ngo1.address,
      dropoffCoordinates: [77.4312, 23.2156],
      distanceKm: 1.98,
      status: 'open',
    },
    {
      donation: donations[4]._id,
      routeType: 'community_route',
      destinationType: 'community_area',
      destinationCommunityArea: communityAreas[0]._id,
      pickupAddress: donations[4].pickupLocation.address,
      pickupCity: 'Bhopal',
      pickupCoordinates: [77.4344, 23.2332],
      dropoffName: communityAreas[0].name,
      dropoffAddress: communityAreas[0].address,
      dropoffCoordinates: [77.4389, 23.2295],
      distanceKm: 0.62,
      status: 'open',
    },
    {
      donation: donations[5]._id,
      routeType: 'ngo_route',
      destinationType: 'ngo',
      destinationNgo: ngo1._id,
      pickupAddress: donations[5].pickupLocation.address,
      pickupCity: 'Bhopal',
      pickupCoordinates: [77.4344, 23.2332],
      dropoffName: ngo1.organizationName,
      dropoffAddress: ngo1.address,
      dropoffCoordinates: [77.4312, 23.2156],
      distanceKm: 1.98,
      assignedVolunteer: volunteer1._id,
      status: 'delivered',
      acceptedAt: hours(-3.9),
      collectedAt: hours(-3.3),
      deliveredAt: hours(-2.5),
      deliveryNotes: 'Demo completed delivery handed to NGO kitchen team.',
      packetsDelivered: 160,
    },
  ]);

  return { users, communityAreas, donations, pickupTasks };
}

const isDirectRun = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];

if (isDirectRun) {
  if (process.env.NODE_ENV === 'production') {
    console.error('Refusing to seed demo accounts in production.');
    process.exit(1);
  }

  connectDB(env.mongoUri)
    .then(async ({ mode }) => {
      const result = await seedDatabase();
      console.log(
        `Seeded Bhopal demo data (${mode}): ${result.users.length} users, ${result.communityAreas.length} community areas, ${result.donations.length} donations, ${result.pickupTasks.length} tasks.`
      );
      await disconnectDB();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('Seed failed:', err.message);
      await disconnectDB().catch(() => {});
      process.exit(1);
    });
}
