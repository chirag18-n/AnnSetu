/**
 * Illustrative demo data for CommunityMap / SuggestedDestinations.
 * IMPORTANT: Demonstration-only. Do NOT present as verified live locations.
 * Coordinates are [lng, lat] (GeoJSON order) to match backend-style payloads.
 */

export const demoMapCenter = [28.6139, 77.209]; // [lat, lng]

export const demoNgos = [
  {
    id: 'demo-ngo-1',
    name: 'Roti Sewa Collective (Demo)',
    address: 'Community Kitchen Hub, Connaught Place, New Delhi',
    contact: '+91 90000 10001',
    availability: 'Daily, 9:00 AM - 8:00 PM',
    coordinates: [77.209, 28.6315],
    mealRequirement: 'Can serve ~120 meals/day',
  },
  {
    id: 'demo-ngo-2',
    name: 'Annapurna Outreach (Demo)',
    address: 'Relief Center, Lajpat Nagar, New Delhi',
    contact: '+91 90000 10002',
    availability: 'Mon-Sat, 10:00 AM - 6:00 PM',
    coordinates: [77.2432, 28.5677],
    mealRequirement: 'Can serve ~200 meals/day',
  },
  {
    id: 'demo-ngo-3',
    name: 'Seva Meals Network (Demo)',
    address: 'Neighborhood Service Point, Karol Bagh, New Delhi',
    contact: '+91 90000 10003',
    availability: 'Daily, 8:00 AM - 9:00 PM',
    coordinates: [77.1905, 28.6512],
    mealRequirement: 'Can serve ~150 meals/day',
  },
];

export const demoCommunityAreas = [
  {
    id: 'demo-community-1',
    name: 'Yamuna Bank Community Point (Demo)',
    locality: 'Yamuna Bank, Delhi',
    estimatedBeneficiaries: 180,
    mealRequirement: 'Approx. 180 meals/day',
    landmark: 'Public distribution point near community hall',
    availability: 'Evening distribution, 6:00 PM - 8:00 PM',
    coordinates: [77.276, 28.6239],
  },
  {
    id: 'demo-community-2',
    name: 'Sarai Kale Khan Community Point (Demo)',
    locality: 'Sarai Kale Khan, Delhi',
    estimatedBeneficiaries: 240,
    mealRequirement: 'Approx. 240 meals/day',
    landmark: 'Public distribution point near bus shelter',
    availability: 'Daily, 5:30 PM - 8:30 PM',
    coordinates: [77.2599, 28.5889],
  },
];

export const demoDonorPickups = [
  {
    id: 'demo-donor-1',
    donorName: 'Spice Garden Restaurant (Demo)',
    foodName: 'Cooked Rice & Dal',
    quantity: '40 meal packets',
    pickupLocation: 'Kitchen Gate, Rajiv Chowk, New Delhi',
    coordinates: [77.2195, 28.6328],
  },
  {
    id: 'demo-donor-2',
    donorName: 'Celebration Banquet (Demo)',
    foodName: 'Assorted Event Meals',
    quantity: '75 meal packets',
    pickupLocation: 'Service Entrance, Dwarka Sector 10, New Delhi',
    coordinates: [77.058, 28.5843],
  },
];

export const demoMapData = {
  ngos: demoNgos,
  communityAreas: demoCommunityAreas,
  donorPickups: demoDonorPickups,
};
