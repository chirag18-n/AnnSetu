import { CommunityArea } from '../models/CommunityArea.js';
import { haversineDistanceKm, resolveCoordinates } from '../utils/geo.js';

export async function listCommunityAreas(req, res, next) {
  try {
    const { city, lat, lng, includeInactive } = req.query;
    const filter = {};
    if (includeInactive !== 'true') filter.isActive = true;
    if (city) filter.city = new RegExp(city.trim(), 'i');

    const areas = await CommunityArea.find(filter).sort({ priorityLevel: 1, createdAt: -1 });

    const refLat = Number(lat);
    const refLng = Number(lng);
    const hasCoords = Number.isFinite(refLat) && Number.isFinite(refLng);

    const enriched = areas.map((area) => {
      const obj = area.toObject();
      if (hasCoords && area.coordinates?.coordinates) {
        obj.distanceKm = haversineDistanceKm([refLng, refLat], area.coordinates.coordinates);
      }
      return obj;
    });

    if (hasCoords) {
      enriched.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
    }

    return res.json({ communityAreas: enriched });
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

    return res.status(201).json({ communityArea: area });
  } catch (err) {
    return next(err);
  }
}
