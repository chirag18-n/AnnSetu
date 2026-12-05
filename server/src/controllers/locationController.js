import { User } from '../models/User.js';
import { CommunityArea } from '../models/CommunityArea.js';
import { Donation } from '../models/Donation.js';
import { haversineDistanceKm, resolveCoordinates } from '../utils/geo.js';

function formatPublicNgoMarker(ngo) {
  return {
    id: ngo._id,
    _id: ngo._id,
    name: ngo.organizationName,
    organizationName: ngo.organizationName,
    address: ngo.address,
    city: ngo.city,
    verificationStatus: ngo.verificationStatus,
    coordinates: ngo.coordinates?.coordinates || [77.4126, 23.2599],
    geoJson: ngo.coordinates,
  };
}

function formatPublicCommunityMarker(area) {
  return {
    id: area._id,
    _id: area._id,
    name: area.name,
    locality: `${area.address}, ${area.city}`,
    city: area.city,
    address: area.address,
    landmark: area.landmark,
    estimatedBeneficiaries: area.estimatedBeneficiaries,
    priorityLevel: area.priorityLevel,
    preferredFoodTypes: area.preferredFoodTypes,
    totalMealsReceived: area.totalMealsReceived,
    coordinates: area.coordinates?.coordinates || [77.4126, 23.2599],
    geoJson: area.coordinates,
  };
}

export async function listNgoLocations(req, res, next) {
  try {
    const { city, verifiedOnly } = req.query;
    const filter = { role: 'ngo' };
    if (city) filter.city = new RegExp(city.trim(), 'i');
    if (verifiedOnly === 'true') filter.verificationStatus = 'verified';

    const ngos = await User.find(filter)
      .select('organizationName address city coordinates verificationStatus')
      .sort({ verificationStatus: -1, createdAt: -1 });

    return res.json({
      ngos: ngos.map(formatPublicNgoMarker),
    });
  } catch (err) {
    return next(err);
  }
}

export async function listCommunityAreas(req, res, next) {
  try {
    const { city, lat, lng, includeInactive } = req.query;
    const filter = {};
    if (includeInactive !== 'true') filter.isActive = true;
    if (city) filter.city = new RegExp(city.trim(), 'i');

    const areas = await CommunityArea.find(filter)
      .select('-localPointOfContact.phone')
      .sort({ priorityLevel: 1, createdAt: -1 });

    const refLat = Number(lat);
    const refLng = Number(lng);
    const hasCoords = Number.isFinite(refLat) && Number.isFinite(refLng);

    const formatted = areas.map((area) => {
      const marker = formatPublicCommunityMarker(area);
      if (hasCoords) {
        marker.distanceKm = haversineDistanceKm([refLng, refLat], marker.coordinates);
      }
      return marker;
    });

    if (hasCoords) {
      formatted.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
    }

    return res.json({ communityAreas: formatted });
  } catch (err) {
    return next(err);
  }
}

export async function listNearbyLocations(req, res, next) {
  try {
    const lng = Number(req.query.lng);
    const lat = Number(req.query.lat);
    const maxDistanceKm = Math.min(Number(req.query.maxDistanceKm) || 25, 100);
    const type = (req.query.type || 'all').toLowerCase();

    if (!Number.isFinite(lng) || !Number.isFinite(lat)) {
      return res.status(400).json({
        message: 'Valid numeric lng and lat query parameters are required.',
      });
    }

    const maxDistanceMeters = maxDistanceKm * 1000;
    const nearQuery = {
      $near: {
        $geometry: { type: 'Point', coordinates: [lng, lat] },
        $maxDistance: maxDistanceMeters,
      },
    };

    const result = { ngos: [], communityAreas: [], donorPickups: [] };

    if (type === 'all' || type === 'ngos') {
      const ngos = await User.find({
        role: 'ngo',
        coordinates: nearQuery,
      })
        .select('organizationName address city coordinates verificationStatus')
        .limit(20);
      result.ngos = ngos.map((n) => ({
        ...formatPublicNgoMarker(n),
        distanceKm: haversineDistanceKm([lng, lat], n.coordinates?.coordinates),
      }));
    }

    if (type === 'all' || type === 'communities') {
      const areas = await CommunityArea.find({
        isActive: true,
        coordinates: nearQuery,
      })
        .select('-localPointOfContact.phone')
        .limit(20);
      result.communityAreas = areas.map((a) => ({
        ...formatPublicCommunityMarker(a),
        distanceKm: haversineDistanceKm([lng, lat], a.coordinates?.coordinates),
      }));
    }

    if (type === 'all' || type === 'donations') {
      const donations = await Donation.find({
        status: { $in: ['available', 'community_approved'] },
        expiryTime: { $gt: new Date() },
        'pickupLocation.coordinates': nearQuery,
      })
        .populate('donor', 'organizationName donorType')
        .limit(20);

      // Expose public commercial/event pickup points only; never expose private individual addresses or personal contacts
      result.donorPickups = donations
        .filter((d) => d.donor && d.donor.donorType !== 'local_individual')
        .map((d) => ({
          id: d._id,
          donorName: d.donor.organizationName || 'Verified Organization',
          foodName: d.foodName,
          quantity: `${d.mealPackets} meal packets`,
          pickupLocation: `${d.pickupLocation?.address}, ${d.pickupCity}`,
          coordinates: d.pickupLocation?.coordinates?.coordinates,
          distanceKm: haversineDistanceKm(
            [lng, lat],
            d.pickupLocation?.coordinates?.coordinates
          ),
        }));
    }

    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function createCommunityArea(req, res, next) {
  try {
    const {
      name,
      city,
      address,
      landmark,
      lat,
      lng,
      estimatedBeneficiaries,
      priorityLevel,
      preferredFoodTypes,
      localPointOfContact,
    } = req.body;

    if (!name || !city || !address) {
      return res.status(400).json({
        message: 'Name, city, and address are required for a community distribution area.',
      });
    }

    const coords = resolveCoordinates({ lat, lng, city, address });
    const area = await CommunityArea.create({
      name: name.trim(),
      city: city.trim(),
      address: address.trim(),
      landmark: landmark ? landmark.trim() : '',
      coordinates: {
        type: 'Point',
        coordinates: coords,
      },
      estimatedBeneficiaries: Number(estimatedBeneficiaries) || 100,
      priorityLevel: ['high', 'medium', 'normal'].includes(priorityLevel)
        ? priorityLevel
        : 'medium',
      preferredFoodTypes: Array.isArray(preferredFoodTypes)
        ? preferredFoodTypes
        : ['cooked_meals', 'packaged_food'],
      localPointOfContact: localPointOfContact || {},
    });

    return res.status(201).json({ communityArea: formatPublicCommunityMarker(area) });
  } catch (err) {
    return next(err);
  }
}
