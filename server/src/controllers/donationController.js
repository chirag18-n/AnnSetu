import { Donation } from '../models/Donation.js';
import { PickupTask } from '../models/PickupTask.js';
import { CommunityArea } from '../models/CommunityArea.js';
import { User } from '../models/User.js';
import { persistUploadedImage } from '../middleware/upload.js';
import { haversineDistanceKm, resolveCoordinates } from '../utils/geo.js';

function buildSuggestedAreas(areas, pickupCoords, pickupCity) {
  const priorityWeight = { high: 0, medium: 1, normal: 2 };
  const normalizedCity = (pickupCity || '').trim().toLowerCase();

  const ranked = areas.map((area) => {
    const areaCoords = area.coordinates?.coordinates;
    const distanceKm = haversineDistanceKm(pickupCoords, areaCoords) ?? 999;
    const sameCity = (area.city || '').trim().toLowerCase() === normalizedCity ? 0 : 1;
    return {
      area: area._id,
      distanceKm,
      sameCity,
      priority: priorityWeight[area.priorityLevel] ?? 1,
    };
  });

  ranked.sort((a, b) => {
    if (a.sameCity !== b.sameCity) return a.sameCity - b.sameCity;
    if (Math.abs(a.distanceKm - b.distanceKm) > 2) return a.distanceKm - b.distanceKm;
    return a.priority - b.priority;
  });

  return ranked.slice(0, 5).map(({ area, distanceKm }) => ({ area, distanceKm }));
}

function parseAllergens(input) {
  if (Array.isArray(input)) {
    return input.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof input === 'string') {
    return input
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

export async function createDonation(req, res, next) {
  try {
    const {
      foodName,
      description,
      category,
      quantity,
      unit,
      mealPackets,
      eventType,
      preparationTime,
      expiryTime,
      pickupLocation,
      pickupAddress,
      pickupLandmark,
      pickupCity,
      pickupInstructions,
      allergens,
      foodImageUrl,
      lat,
      lng,
    } = req.body;

    const resolvedAddress =
      (typeof pickupLocation === 'string' ? pickupLocation : pickupLocation?.address) ||
      pickupAddress;

    if (!foodName || !description || !quantity || !mealPackets || !resolvedAddress || !pickupCity) {
      return res.status(400).json({
        message:
          'Food name, description, quantity, meal packets, pickup address, and pickup city are required.',
      });
    }

    const prepDate = preparationTime ? new Date(preparationTime) : new Date();
    const expDate = expiryTime
      ? new Date(expiryTime)
      : new Date(Date.now() + 5 * 60 * 60 * 1000);

    if (Number.isNaN(prepDate.getTime()) || Number.isNaN(expDate.getTime())) {
      return res.status(400).json({ message: 'Invalid preparation or expiry timestamp.' });
    }
    if (expDate <= prepDate) {
      return res.status(400).json({ message: 'Expiry time must be later than preparation time.' });
    }

    const coords = resolveCoordinates({
      lat: lat ?? pickupLocation?.lat,
      lng: lng ?? pickupLocation?.lng,
      city: pickupCity,
      address: resolvedAddress,
    });

    let foodImage = { url: foodImageUrl || '', publicId: '' };
    if (req.file) {
      const uploaded = await persistUploadedImage(req.file);
      if (uploaded) foodImage = uploaded;
    }

    const donation = await Donation.create({
      donor: req.user._id,
      foodName: foodName.trim(),
      description: description.trim(),
      category: category || 'cooked_meals',
      quantity: Number(quantity),
      unit: unit || 'kg',
      mealPackets: Number(mealPackets),
      eventType: eventType || 'restaurant_daily',
      preparationTime: prepDate,
      expiryTime: expDate,
      pickupLocation: {
        address: resolvedAddress.trim(),
        landmark: (pickupLandmark || pickupLocation?.landmark || '').trim(),
        coordinates: {
          type: 'Point',
          coordinates: coords,
        },
      },
      pickupCity: pickupCity.trim(),
      pickupInstructions: (pickupInstructions || '').trim(),
      allergens: parseAllergens(allergens),
      foodImage,
      status: 'available',
      routeType: 'unassigned',
      statusHistory: [
        {
          status: 'available',
          actor: req.user._id,
          actorRole: req.user.role,
          note: `Listed ${mealPackets} meal packets in ${pickupCity.trim()}`,
        },
      ],
    });

    await User.findByIdAndUpdate(req.user._id, {
      $inc: { 'stats.donationsCreated': 1 },
    });

    const populated = await Donation.findById(donation._id).populate(
      'donor',
      'name organizationName donorType phone city verificationStatus'
    );

    return res.status(201).json({ donation: populated });
  } catch (err) {
    return next(err);
  }
}

export async function listDonations(req, res, next) {
  try {
    const { status, city, category, routeType, mine, forNgo } = req.query;
    const filter = {};

    if (status) {
      filter.status = { $in: status.split(',').map((s) => s.trim()) };
    }
    if (city) {
      filter.pickupCity = new RegExp(city.trim(), 'i');
    }
    if (category) {
      filter.category = category;
    }
    if (routeType) {
      filter.routeType = routeType;
    }

    if (mine === 'true' && req.user) {
      if (req.user.role === 'donor') {
        filter.donor = req.user._id;
      } else if (req.user.role === 'ngo') {
        filter.claimedByNgo = req.user._id;
      }
    }

    if (forNgo === 'true' && req.user?.role === 'ngo') {
      filter.status = 'available';
      filter['declinedByNgos.ngo'] = { $ne: req.user._id };
    }

    const donations = await Donation.find(filter)
      .populate('donor', 'name organizationName donorType phone address city verificationStatus')
      .populate('claimedByNgo', 'organizationName phone address city verificationStatus')
      .populate('approvedCommunityArea', 'name city address landmark estimatedBeneficiaries priorityLevel')
      .populate('suggestedCommunityAreas.area', 'name city address estimatedBeneficiaries priorityLevel coordinates')
      .sort({ createdAt: -1 });

    return res.json({ donations });
  } catch (err) {
    return next(err);
  }
}

export async function getDonationById(req, res, next) {
  try {
    const donation = await Donation.findById(req.params.id)
      .populate('donor', 'name organizationName donorType phone address city verificationStatus')
      .populate('claimedByNgo', 'organizationName phone address city verificationStatus')
      .populate('approvedCommunityArea')
      .populate('approvedByCoordinator', 'name email')
      .populate('suggestedCommunityAreas.area')
      .populate('declinedByNgos.ngo', 'organizationName city');

    if (!donation) {
      return res.status(404).json({ message: 'Donation not found.' });
    }

    const pickupTask = await PickupTask.findOne({ donation: donation._id }).populate(
      'assignedVolunteer',
      'name phone city verificationStatus'
    );

    return res.json({ donation, pickupTask });
  } catch (err) {
    return next(err);
  }
}

export async function claimDonation(req, res, next) {
  try {
    const donation = await Donation.findById(req.params.id);
    if (!donation) {
      return res.status(404).json({ message: 'Donation not found.' });
    }

    if (!['available', 'ngo_declined'].includes(donation.status)) {
      return res.status(400).json({
        message: `Donation cannot be claimed in its current state (${donation.status}).`,
      });
    }

    const ngo = req.user;
    const pickupCoords = donation.pickupLocation?.coordinates?.coordinates || [77.209, 28.6139];
    const dropoffCoords = ngo.coordinates?.coordinates || pickupCoords;
    const distanceKm = haversineDistanceKm(pickupCoords, dropoffCoords) ?? 0;

    donation.status = 'claimed_by_ngo';
    donation.routeType = 'ngo_route';
    donation.claimedByNgo = ngo._id;
    donation.statusHistory.push({
      status: 'claimed_by_ngo',
      actor: ngo._id,
      actorRole: ngo.role,
      note: `Claimed by NGO ${ngo.organizationName}`,
    });
    await donation.save();

    let pickupTask = await PickupTask.findOne({ donation: donation._id });
    if (!pickupTask) {
      pickupTask = await PickupTask.create({
        donation: donation._id,
        routeType: 'ngo_route',
        destinationType: 'ngo',
        destinationNgo: ngo._id,
        pickupAddress: donation.pickupLocation.address,
        pickupCity: donation.pickupCity,
        pickupCoordinates: pickupCoords,
        dropoffName: ngo.organizationName,
        dropoffAddress: ngo.address,
        dropoffCoordinates: dropoffCoords,
        distanceKm,
        status: 'open',
      });
    }

    const populatedDonation = await Donation.findById(donation._id)
      .populate('donor', 'name organizationName donorType phone city')
      .populate('claimedByNgo', 'organizationName phone address city');

    return res.json({ donation: populatedDonation, pickupTask });
  } catch (err) {
    return next(err);
  }
}

export async function declineDonation(req, res, next) {
  try {
    const { reason, escalateToCommunity } = req.body;
    const donation = await Donation.findById(req.params.id);
    if (!donation) {
      return res.status(404).json({ message: 'Donation not found.' });
    }

    if (!['available', 'ngo_declined'].includes(donation.status)) {
      return res.status(400).json({
        message: `Donation cannot be declined in state (${donation.status}).`,
      });
    }

    const alreadyDeclined = donation.declinedByNgos.some(
      (entry) => entry.ngo.toString() === req.user._id.toString()
    );
    if (!alreadyDeclined) {
      donation.declinedByNgos.push({
        ngo: req.user._id,
        reason: (reason || 'Capacity / logistics unavailable').trim(),
      });
    }

    // Check if all NGOs in the city have declined or explicit escalation was requested
    const cityNgosCount = await User.countDocuments({
      role: 'ngo',
      city: new RegExp(`^${donation.pickupCity}$`, 'i'),
    });

    const shouldEscalate =
      escalateToCommunity === true ||
      cityNgosCount <= 1 ||
      donation.declinedByNgos.length >= cityNgosCount;

    if (shouldEscalate) {
      const areas = await CommunityArea.find({ isActive: true });
      const pickupCoords = donation.pickupLocation?.coordinates?.coordinates;
      donation.status = 'ngo_declined';
      donation.suggestedCommunityAreas = buildSuggestedAreas(
        areas,
        pickupCoords,
        donation.pickupCity
      );
      donation.statusHistory.push({
        status: 'ngo_declined',
        actor: req.user._id,
        actorRole: req.user.role,
        note: `Declined by ${req.user.organizationName}; nearby community areas suggested for coordinator approval`,
      });
    } else {
      donation.statusHistory.push({
        status: donation.status,
        actor: req.user._id,
        actorRole: req.user.role,
        note: `Declined by ${req.user.organizationName}: ${(reason || 'Unavailable').trim()}`,
      });
    }

    await donation.save();

    const populated = await Donation.findById(donation._id)
      .populate('suggestedCommunityAreas.area')
      .populate('declinedByNgos.ngo', 'organizationName city');

    return res.json({
      donation: populated,
      escalatedToCommunity: shouldEscalate,
    });
  } catch (err) {
    return next(err);
  }
}

export async function escalateToCommunity(req, res, next) {
  try {
    const donation = await Donation.findById(req.params.id);
    if (!donation) {
      return res.status(404).json({ message: 'Donation not found.' });
    }

    if (!['available', 'ngo_declined'].includes(donation.status)) {
      return res.status(400).json({
        message: `Donation cannot be escalated in state (${donation.status}).`,
      });
    }

    const areas = await CommunityArea.find({ isActive: true });
    const pickupCoords = donation.pickupLocation?.coordinates?.coordinates;
    donation.status = 'ngo_declined';
    donation.suggestedCommunityAreas = buildSuggestedAreas(
      areas,
      pickupCoords,
      donation.pickupCity
    );
    donation.statusHistory.push({
      status: 'ngo_declined',
      actor: req.user._id,
      actorRole: req.user.role,
      note: req.body?.note || 'No suitable NGO available; escalated to Community Route suggestions',
    });

    await donation.save();

    const populated = await Donation.findById(donation._id).populate(
      'suggestedCommunityAreas.area'
    );
    return res.json({ donation: populated });
  } catch (err) {
    return next(err);
  }
}

export async function approveCommunityRoute(req, res, next) {
  try {
    const { communityAreaId, note } = req.body;
    if (!communityAreaId) {
      return res.status(400).json({ message: 'communityAreaId is required.' });
    }

    const [donation, area] = await Promise.all([
      Donation.findById(req.params.id),
      CommunityArea.findById(communityAreaId),
    ]);

    if (!donation) {
      return res.status(404).json({ message: 'Donation not found.' });
    }
    if (!area || !area.isActive) {
      return res.status(404).json({ message: 'Community distribution area not found or inactive.' });
    }
    if (!['ngo_declined', 'available'].includes(donation.status)) {
      return res.status(400).json({
        message: `Donation cannot be approved for community route in state (${donation.status}).`,
      });
    }

    const pickupCoords = donation.pickupLocation?.coordinates?.coordinates || [77.209, 28.6139];
    const dropoffCoords = area.coordinates?.coordinates || pickupCoords;
    const distanceKm = haversineDistanceKm(pickupCoords, dropoffCoords) ?? 0;

    donation.status = 'community_approved';
    donation.routeType = 'community_route';
    donation.approvedCommunityArea = area._id;
    donation.approvedByCoordinator = req.user._id;
    donation.statusHistory.push({
      status: 'community_approved',
      actor: req.user._id,
      actorRole: req.user.role,
      note: note || `Approved for community distribution at ${area.name} (${area.city})`,
    });
    await donation.save();

    let pickupTask = await PickupTask.findOne({ donation: donation._id });
    if (!pickupTask) {
      pickupTask = await PickupTask.create({
        donation: donation._id,
        routeType: 'community_route',
        destinationType: 'community_area',
        destinationCommunityArea: area._id,
        pickupAddress: donation.pickupLocation.address,
        pickupCity: donation.pickupCity,
        pickupCoordinates: pickupCoords,
        dropoffName: area.name,
        dropoffAddress: area.address,
        dropoffCoordinates: dropoffCoords,
        distanceKm,
        status: 'open',
      });
    }

    const populated = await Donation.findById(donation._id)
      .populate('donor', 'name organizationName phone city')
      .populate('approvedCommunityArea')
      .populate('approvedByCoordinator', 'name email');

    return res.json({ donation: populated, pickupTask });
  } catch (err) {
    return next(err);
  }
}
