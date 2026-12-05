import { fileURLToPath } from 'url';
import { connectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { CommunityArea } from '../models/CommunityArea.js';
import { Donation } from '../models/Donation.js';
import { PickupTask } from '../models/PickupTask.js';

export async function seedDatabase() {
  await Promise.all([
    User.deleteMany({}),
    CommunityArea.deleteMany({}),
    Donation.deleteMany({}),
    PickupTask.deleteMany({}),
  ]);

  const users = await User.create([
    {
      role: 'donor',
      name: 'Rajesh Malhotra',
      organizationName: 'Saffron Courtyard Hotel & Banquets',
      donorType: 'restaurant_hotel',
      email: 'donor@annsetu.org',
      phone: '+91 98110 44210',
      address: '14 Janpath Road, Connaught Place',
      city: 'New Delhi',
      coordinates: { type: 'Point', coordinates: [77.2195, 28.6289] },
      passwordHash: 'Password123!',
      verificationStatus: 'verified',
      stats: { donationsCreated: 3, mealsRescued: 240, deliveriesCompleted: 0 },
    },
    {
      role: 'donor',
      name: 'Meera Kapoor',
      organizationName: 'Kapoor Grand Wedding Lawns',
      donorType: 'wedding_event',
      email: 'wedding@annsetu.org',
      phone: '+91 98201 77880',
      address: 'Plot 22, Chattarpur Mandir Road',
      city: 'New Delhi',
      coordinates: { type: 'Point', coordinates: [77.1855, 28.5067] },
      passwordHash: 'Password123!',
      verificationStatus: 'verified',
      stats: { donationsCreated: 1, mealsRescued: 0, deliveriesCompleted: 0 },
    },
    {
      role: 'ngo',
      name: 'Ananya Verma',
      organizationName: 'Asha Annadaan Foundation',
      email: 'ngo@annsetu.org',
      phone: '+91 98182 33091',
      address: '42B Karol Bagh Institutional Area',
      city: 'New Delhi',
      coordinates: { type: 'Point', coordinates: [77.1902, 28.6518] },
      passwordHash: 'Password123!',
      verificationStatus: 'verified',
      stats: { donationsCreated: 0, mealsRescued: 540, deliveriesCompleted: 11 },
    },
    {
      role: 'ngo',
      name: 'Vikram Singh',
      organizationName: 'Seva Roti Bank',
      email: 'seva@annsetu.org',
      phone: '+91 98990 11234',
      address: '18 Lajpat Nagar Phase II',
      city: 'New Delhi',
      coordinates: { type: 'Point', coordinates: [77.2433, 28.5677] },
      passwordHash: 'Password123!',
      verificationStatus: 'pending',
      stats: { donationsCreated: 0, mealsRescued: 180, deliveriesCompleted: 4 },
    },
    {
      role: 'volunteer',
      name: 'Arjun Nair',
      email: 'volunteer@annsetu.org',
      phone: '+91 97114 55602',
      address: '89 Patel Nagar East',
      city: 'New Delhi',
      coordinates: { type: 'Point', coordinates: [77.1704, 28.6477] },
      passwordHash: 'Password123!',
      verificationStatus: 'verified',
      stats: { donationsCreated: 0, mealsRescued: 320, deliveriesCompleted: 9 },
    },
    {
      role: 'coordinator',
      name: 'Dr. Kavita Deshmukh',
      organizationName: 'AnnSetu City Command',
      email: 'coordinator@annsetu.org',
      phone: '+91 98100 90001',
      address: 'AnnSetu Civic Hub, Mandi House',
      city: 'New Delhi',
      coordinates: { type: 'Point', coordinates: [77.2341, 28.6258] },
      passwordHash: 'Password123!',
      verificationStatus: 'verified',
    },
  ]);

  const [hotelDonor, weddingDonor, primaryNgo, , volunteer, coordinator] = users;

  const communityAreas = await CommunityArea.create([
    {
      name: 'Yamuna Pushta Night Shelter & Basti',
      city: 'New Delhi',
      address: 'Near Kashmere Gate ISBT Ring Road',
      landmark: 'Opposite Yamuna Ghat Gate 3',
      coordinates: { type: 'Point', coordinates: [77.2314, 28.6675] },
      estimatedBeneficiaries: 220,
      priorityLevel: 'high',
      preferredFoodTypes: ['cooked_meals', 'packaged_food'],
      localPointOfContact: { name: 'Ramesh Pradhan', phone: '+91 98711 20304' },
      totalMealsReceived: 480,
    },
    {
      name: 'Nizamuddin Station Daily Wage Hub',
      city: 'New Delhi',
      address: 'Sarai Kale Khan Transit Camp',
      landmark: 'Outside Foot Overbridge East',
      coordinates: { type: 'Point', coordinates: [77.2564, 28.5892] },
      estimatedBeneficiaries: 160,
      priorityLevel: 'high',
      preferredFoodTypes: ['cooked_meals', 'bakery_dairy', 'fruits_vegetables'],
      localPointOfContact: { name: 'Salma Begum', phone: '+91 98104 67891' },
      totalMealsReceived: 310,
    },
    {
      name: 'AIIMS Attendant Care Shelter',
      city: 'New Delhi',
      address: 'Safdarjung Metro Gate 2 Rain Basera',
      landmark: 'Adjacent to Trauma Centre Gate',
      coordinates: { type: 'Point', coordinates: [77.2073, 28.5672] },
      estimatedBeneficiaries: 185,
      priorityLevel: 'medium',
      preferredFoodTypes: ['cooked_meals', 'beverages', 'packaged_food'],
      localPointOfContact: { name: 'Suresh Yadav', phone: '+91 99105 33219' },
      totalMealsReceived: 295,
    },
    {
      name: 'Okhla Phase II Labour Colony',
      city: 'New Delhi',
      address: 'Block C Community Grounds, Okhla',
      landmark: 'Near ESI Dispensary',
      coordinates: { type: 'Point', coordinates: [77.2741, 28.5355] },
      estimatedBeneficiaries: 140,
      priorityLevel: 'medium',
      preferredFoodTypes: ['cooked_meals', 'mixed_surplus'],
      localPointOfContact: { name: 'Geeta Devi', phone: '+91 97188 45120' },
      totalMealsReceived: 120,
    },
  ]);

  const now = Date.now();
  const hours = (h) => new Date(now + h * 60 * 60 * 1000);

  const donations = await Donation.create([
    {
      donor: hotelDonor._id,
      foodName: 'Vegetable Biryani & Dal Tadka Trays',
      description:
        'Freshly prepared surplus banquet trays kept in insulated food-grade warmers. Zero contamination, untouched buffet reserve.',
      category: 'cooked_meals',
      quantity: 35,
      unit: 'kg',
      mealPackets: 120,
      eventType: 'hotel_buffet',
      preparationTime: hours(-1.5),
      expiryTime: hours(5.5),
      pickupLocation: {
        address: '14 Janpath Road, Connaught Place',
        landmark: 'Service Gate B near Banquets',
        coordinates: { type: 'Point', coordinates: [77.2195, 28.6289] },
      },
      pickupCity: 'New Delhi',
      pickupInstructions: 'Call duty chef at service gate. Bring insulated boxes if possible.',
      allergens: ['Dairy', 'Ghee'],
      foodImage: {
        url: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=900&q=80',
      },
      routeType: 'unassigned',
      status: 'available',
      statusHistory: [
        {
          status: 'available',
          actor: hotelDonor._id,
          actorRole: 'donor',
          note: 'Listed 120 meal packets in New Delhi',
          timestamp: hours(-0.5),
        },
      ],
    },
    {
      donor: weddingDonor._id,
      foodName: 'Paneer Curry, Tandoori Roti & Gulab Jamun',
      description:
        'Hygienically packed vegetarian wedding feast surplus packed in 150 individual biodegradable boxes.',
      category: 'cooked_meals',
      quantity: 48,
      unit: 'kg',
      mealPackets: 150,
      eventType: 'wedding',
      preparationTime: hours(-2),
      expiryTime: hours(4.5),
      pickupLocation: {
        address: 'Plot 22, Chattarpur Mandir Road',
        landmark: 'Royal Lawn Kitchen Exit',
        coordinates: { type: 'Point', coordinates: [77.1855, 28.5067] },
      },
      pickupCity: 'New Delhi',
      pickupInstructions: 'Ask for catering supervisor Rajesh at Kitchen Exit 2.',
      allergens: ['Dairy', 'Gluten', 'Cashews'],
      foodImage: {
        url: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=900&q=80',
      },
      routeType: 'unassigned',
      status: 'ngo_declined',
      declinedByNgos: [
        {
          ngo: primaryNgo._id,
          reason: 'Cold storage capacity reached for late-night shift',
          declinedAt: hours(-0.3),
        },
      ],
      suggestedCommunityAreas: [
        { area: communityAreas[2]._id, distanceKm: 7.1 },
        { area: communityAreas[3]._id, distanceKm: 9.2 },
        { area: communityAreas[1]._id, distanceKm: 11.4 },
      ],
      statusHistory: [
        {
          status: 'available',
          actor: weddingDonor._id,
          actorRole: 'donor',
          note: 'Listed 150 meal packets from wedding event',
          timestamp: hours(-1),
        },
        {
          status: 'ngo_declined',
          actor: primaryNgo._id,
          actorRole: 'ngo',
          note: 'Declined by Asha Annadaan Foundation; community zones suggested',
          timestamp: hours(-0.3),
        },
      ],
    },
    {
      donor: hotelDonor._id,
      foodName: 'Artisan Multigrain Bread & Muffin Assortment',
      description:
        'Same-day bakery surplus sealed in clean trays. Ready for immediate morning/evening distribution.',
      category: 'bakery_dairy',
      quantity: 22,
      unit: 'boxes',
      mealPackets: 85,
      eventType: 'restaurant_daily',
      preparationTime: hours(-3),
      expiryTime: hours(12),
      pickupLocation: {
        address: '14 Janpath Road, Connaught Place',
        landmark: 'Bakery Loading Bay',
        coordinates: { type: 'Point', coordinates: [77.2195, 28.6289] },
      },
      pickupCity: 'New Delhi',
      pickupInstructions: 'Collect from bakery counter reception.',
      allergens: ['Gluten', 'Dairy'],
      foodImage: {
        url: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=900&q=80',
      },
      routeType: 'ngo_route',
      status: 'claimed_by_ngo',
      claimedByNgo: primaryNgo._id,
      statusHistory: [
        {
          status: 'available',
          actor: hotelDonor._id,
          actorRole: 'donor',
          note: 'Listed 85 bakery meal packets',
          timestamp: hours(-2),
        },
        {
          status: 'claimed_by_ngo',
          actor: primaryNgo._id,
          actorRole: 'ngo',
          note: 'Claimed by Asha Annadaan Foundation',
          timestamp: hours(-1),
        },
      ],
    },
    {
      donor: hotelDonor._id,
      foodName: 'Khichdi, Mixed Veg & Fruit Packets',
      description:
        'Nutritious warm meal kits packed for community shelter distribution.',
      category: 'packaged_food',
      quantity: 60,
      unit: 'kg',
      mealPackets: 240,
      eventType: 'corporate_event',
      preparationTime: hours(-6),
      expiryTime: hours(1),
      pickupLocation: {
        address: '14 Janpath Road, Connaught Place',
        landmark: 'Main Porch',
        coordinates: { type: 'Point', coordinates: [77.2195, 28.6289] },
      },
      pickupCity: 'New Delhi',
      pickupInstructions: 'Delivered to Yamuna Pushta community shelter.',
      allergens: [],
      foodImage: {
        url: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=80',
      },
      routeType: 'community_route',
      status: 'delivered',
      approvedCommunityArea: communityAreas[0]._id,
      approvedByCoordinator: coordinator._id,
      statusHistory: [
        {
          status: 'available',
          actor: hotelDonor._id,
          actorRole: 'donor',
          note: 'Listed 240 meal packets',
          timestamp: hours(-5.5),
        },
        {
          status: 'ngo_declined',
          actor: primaryNgo._id,
          actorRole: 'ngo',
          note: 'Escalated to Community Route',
          timestamp: hours(-5),
        },
        {
          status: 'community_approved',
          actor: coordinator._id,
          actorRole: 'coordinator',
          note: 'Approved for Yamuna Pushta Night Shelter & Basti',
          timestamp: hours(-4.5),
        },
        {
          status: 'delivered',
          actor: volunteer._id,
          actorRole: 'volunteer',
          note: 'Delivered all 240 packets with local point of contact',
          timestamp: hours(-3),
        },
      ],
    },
  ]);

  await PickupTask.create([
    {
      donation: donations[2]._id,
      routeType: 'ngo_route',
      destinationType: 'ngo',
      destinationNgo: primaryNgo._id,
      pickupAddress: donations[2].pickupLocation.address,
      pickupCity: 'New Delhi',
      pickupCoordinates: [77.2195, 28.6289],
      dropoffName: primaryNgo.organizationName,
      dropoffAddress: primaryNgo.address,
      dropoffCoordinates: [77.1902, 28.6518],
      distanceKm: 3.8,
      status: 'open',
    },
    {
      donation: donations[3]._id,
      routeType: 'community_route',
      destinationType: 'community_area',
      destinationCommunityArea: communityAreas[0]._id,
      pickupAddress: donations[3].pickupLocation.address,
      pickupCity: 'New Delhi',
      pickupCoordinates: [77.2195, 28.6289],
      dropoffName: communityAreas[0].name,
      dropoffAddress: communityAreas[0].address,
      dropoffCoordinates: [77.2314, 28.6675],
      distanceKm: 4.5,
      assignedVolunteer: volunteer._id,
      status: 'delivered',
      acceptedAt: hours(-4.2),
      collectedAt: hours(-3.8),
      deliveredAt: hours(-3),
      deliveryNotes: 'Distributed smoothly to families near Gate 3.',
      packetsDelivered: 240,
    },
  ]);

  return { users, communityAreas, donations };
}

const isDirectRun =
  process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];

if (isDirectRun) {
  connectDB(env.mongoUri)
    .then(async () => {
      const result = await seedDatabase();
      console.log(
        `Seeded ${result.users.length} users, ${result.communityAreas.length} community areas, and ${result.donations.length} donations.`
      );
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
