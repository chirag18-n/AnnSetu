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

function isExpired(donation) {
  return Boolean(donation?.expiryTime && new Date(donation.expiryTime) <= new Date());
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

    const numQuantity = Number(quantity);
    const numPackets = Number(mealPackets);
    if (!Number.isFinite(numQuantity) || numQuantity <= 0) {
      return res.status(400).json({ message: 'Quantity must be greater than zero.' });
    }
    if (!Number.isInteger(numPackets) || numPackets < 1) {
      return res.status(400).json({ message: 'Meal packets must be a positive whole number.' });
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
    if (expDate <= new Date()) {
      return res.status(400).json({ message: 'Expiry time must be in the future.' });
    }

    const coords = resolveCoordinates({
      lat: lat ?? pickupLocation?.lat ?? pickupLocation?.coordinates?.[1],
      lng: lng ?? pickupLocation?.lng ?? pickupLocation?.coordinates?.[0],
      city: pickupCity,
      address: resolvedAddress,
    });

    let safeImageUrl = '';
    if (foodImageUrl) {
      const trimmedUrl = String(foodImageUrl).trim();
      if (!/^https?:\/\//i.test(trimmedUrl)) {
        return res.status(400).json({
          message: 'Food image URL must start with http:// or https://.',
        });
      }
      safeImageUrl = trimmedUrl;
    }

    let foodImage = { url: safeImageUrl, publicId: '' };
    if (req.file) {
      const uploaded = await persistUploadedImage(req.file);
      if (uploaded) foodImage = uploaded;
    }

    const donation = await Donation.create({
      donor: req.user._id,
      foodName: foodName.trim(),
      description: description.trim(),
      category: category || 'cooked_meals',
      quantity: numQuantity,
      unit: unit || 'kg',
      mealPackets: numPackets,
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
          note: `Listed ${numPackets} meal packets in ${pickupCity.trim()}`,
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
    const { status, city, category, routeType, forNgo, activeOnly } = req.query;
    if (req.user.role === 'volunteer') {
      return res.status(403).json({
        message: 'Volunteers should view pickup missions via /api/tasks/available or /api/tasks/mine.',
      });
    }

    const filter = {};
    if (req.user.role === 'donor') {
      filter.donor = req.user._id;
    }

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
    if (activeOnly === 'true') {
      filter.expiryTime = { $gt: new Date() };
    }

    if (forNgo === 'true' && req.user?.role === 'ngo') {
      filter.status = 'available';
      filter.expiryTime = { $gt: new Date() };
      filter['declinedByNgos.ngo'] = { $ne: req.user._id };
    }

    const donations = await Donation.find(filter)
      .populate('donor', 'name organizationName donorType address city verificationStatus')
      .populate('claimedByNgo', 'organizationName address city verificationStatus')
      .populate('approvedCommunityArea', 'name city address landmark estimatedBeneficiaries priorityLevel')
      .populate('suggestedCommunityAreas.area', 'name city address estimatedBeneficiaries priorityLevel coordinates')
      .sort({ createdAt: -1 });

    return res.json({ donations });
  } catch (err) {
    return next(err);
  }
}

export async function listMyDonations(req, res, next) {
  try {
    const filter = req.user.role === 'coordinator' ? {} : { donor: req.user._id };
    const donations = await Donation.find(filter)
      .populate('donor', 'name organizationName donorType phone address city verificationStatus')
      .populate('claimedByNgo', 'organizationName phone address city verificationStatus')
      .populate('approvedCommunityArea', 'name city address landmark estimatedBeneficiaries priorityLevel')
      .populate('suggestedCommunityAreas.area', 'name city address estimatedBeneficiaries priorityLevel')
      .sort({ createdAt: -1 });

    return res.json({ donations });
  } catch (err) {
    return next(err);
  }
}

export async function listMyClaims(req, res, next) {
  try {
    const filter =
      req.user.role === 'coordinator'
        ? { claimedByNgo: { $ne: null } }
        : { claimedByNgo: req.user._id };

    const donations = await Donation.find(filter)
      .populate('donor', 'name organizationName donorType phone address city verificationStatus')
      .populate('claimedByNgo', 'organizationName phone address city verificationStatus')
      .sort({ updatedAt: -1 });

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

    const isOwner = donation.donor?._id?.toString() === req.user._id.toString();
    const isCoord = req.user.role === 'coordinator';
    const isClaimingNgo = donation.claimedByNgo?._id?.toString() === req.user._id.toString();
    const isAssignedVolunteer =
      pickupTask?.assignedVolunteer?._id?.toString() === req.user._id.toString();

    if (req.user.role === 'donor' && !isOwner) {
      return res.status(403).json({ message: 'You can only view your own donations.' });
    }
    if (req.user.role === 'volunteer' && !isAssignedVolunteer) {
      return res.status(403).json({
        message: 'Volunteers can only view donations assigned to their pickup tasks.',
      });
    }

    const obj = donation.toObject();
    if (!isOwner && !isCoord && !isClaimingNgo && !isAssignedVolunteer && obj.donor) {
      delete obj.donor.phone;
      if (obj.donor.donorType === 'local_individual') {
        delete obj.donor.address;
      }
    }

    return res.json({ donation: obj, pickupTask });
  } catch (err) {
    return next(err);
  }
}

export async function getSuggestedDestinations(req, res, next) {
  try {
    const donation = await Donation.findById(req.params.id);
    if (!donation) {
      return res.status(404).json({ message: 'Donation not found.' });
    }

    const pickupCoords = donation.pickupLocation?.coordinates?.coordinates;
    const declinedIds = donation.declinedByNgos.map((d) => d.ngo.toString());

    const [ngos, areas] = await Promise.all([
      User.find({ role: 'ngo', _id: { $nin: declinedIds } }).select(
        'organizationName address city coordinates verificationStatus'
      ),
      CommunityArea.find({ isActive: true }).select('-localPointOfContact.phone'),
    ]);

    const rankedNgos = ngos
      .map((ngo) => ({
        ...ngo.toObject(),
        distanceKm: haversineDistanceKm(pickupCoords, ngo.coordinates?.coordinates) ?? 999,
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm);

    const rankedCommunities = areas
      .map((area) => ({
        ...area.toObject(),
        distanceKm: haversineDistanceKm(pickupCoords, area.coordinates?.coordinates) ?? 999,
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm);

    return res.json({
      donationId: donation._id,
      ngos: rankedNgos,
      communityAreas: rankedCommunities,
    });
  } catch (err) {
    return next(err);
  }
}

export async function claimDonation(req, res, next) {
  try {
    const existing = await Donation.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ message: 'Donation not found.' });
    }
    if (isExpired(existing)) {
      return res.status(400).json({
        message: 'This food donation has expired and cannot be claimed.',
      });
    }

    const ngo = req.user;
    // Atomic update guarantees duplicate NGO claims cannot succeed concurrently
    const donation = await Donation.findOneAndUpdate(
      {
        _id: req.params.id,
        status: { $in: ['available', 'ngo_declined'] },
        claimedByNgo: null,
        approvedCommunityArea: null,
        expiryTime: { $gt: new Date() },
      },
      {
        $set: {
          status: 'claimed_by_ngo',
          routeType: 'ngo_route',
          claimedByNgo: ngo._id,
        },
        $push: {
          statusHistory: {
            status: 'claimed_by_ngo',
            actor: ngo._id,
            actorRole: ngo.role,
            note: `Claimed by NGO ${ngo.organizationName}`,
          },
        },
      },
      { new: true }
    );

    if (!donation) {
      return res.status(409).json({
        message: 'Donation has already been claimed, routed, or expired.',
      });
    }

    const pickupCoords = donation.pickupLocation?.coordinates?.coordinates || [77.209, 28.6139];
    const dropoffCoords = ngo.coordinates?.coordinates || pickupCoords;
    const distanceKm = haversineDistanceKm(pickupCoords, dropoffCoords) ?? 0;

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
    if (isExpired(donation)) {
      return res.status(400).json({ message: 'Expired food cannot be routed.' });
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

    const cityNgosCount = await User.countDocuments({
      role: 'ngo',
      city: new RegExp(`^${donation.pickupCity}$`, 'i'),
    });

    const shouldSuggestCommunity =
      escalateToCommunity === true ||
      cityNgosCount <= 1 ||
      donation.declinedByNgos.length >= cityNgosCount;

    // Never auto-redirect food without authorized coordinator approval:
    // only mark ngo_declined and attach suggestedCommunityAreas for coordinator review.
    if (shouldSuggestCommunity) {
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
      awaitingCommunityApproval: shouldSuggestCommunity,
    });
  } catch (err) {
    return next(err);
  }
}

export async function assignVolunteer(req, res, next) {
  try {
    const { volunteerId } = req.body;
    if (!volunteerId) {
      return res.status(400).json({ message: 'volunteerId is required.' });
    }

    const [donation, volunteer] = await Promise.all([
      Donation.findById(req.params.id),
      User.findOne({ _id: volunteerId, role: 'volunteer' }),
    ]);

    if (!donation) {
      return res.status(404).json({ message: 'Donation not found.' });
    }
    if (!volunteer) {
      return res.status(404).json({ message: 'Volunteer account not found.' });
    }
    if (isExpired(donation)) {
      return res.status(400).json({ message: 'Cannot assign volunteer to expired food.' });
    }

    if (
      req.user.role === 'ngo' &&
      donation.claimedByNgo?.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        message: 'NGOs can only assign volunteers to donations they claimed.',
      });
    }

    const task = await PickupTask.findOneAndUpdate(
      {
        donation: donation._id,
        status: 'open',
        assignedVolunteer: null,
      },
      {
        $set: {
          status: 'accepted',
          assignedVolunteer: volunteer._id,
          acceptedAt: new Date(),
        },
      },
      { new: true }
    );

    if (!task) {
      return res.status(409).json({
        message: 'No open pickup task available for volunteer assignment.',
      });
    }

    donation.status = 'pickup_assigned';
    donation.statusHistory.push({
      status: 'pickup_assigned',
      actor: req.user._id,
      actorRole: req.user.role,
      note: `Assigned volunteer ${volunteer.name}`,
    });
    await donation.save();

    return res.json({ donation, pickupTask: task });
  } catch (err) {
    return next(err);
  }
}

export async function updateDonationStatus(req, res, next) {
  try {
    const { status, note } = req.body;
    const donation = await Donation.findById(req.params.id);
    if (!donation) {
      return res.status(404).json({ message: 'Donation not found.' });
    }

    const isDonorOwner = donation.donor.toString() === req.user._id.toString();
    const isCoord = req.user.role === 'coordinator';
    const isClaimingNgo = donation.claimedByNgo?.toString() === req.user._id.toString();

    if (!isDonorOwner && !isCoord && !isClaimingNgo) {
      return res.status(403).json({
        message: 'You do not have permission to update this donation status.',
      });
    }

    const allowedTransitions = {
      available: ['ngo_declined', 'cancelled', 'expired'],
      ngo_declined: ['cancelled', 'expired'],
      claimed_by_ngo: ['cancelled', 'expired'],
      community_approved: ['cancelled', 'expired'],
    };

    if (!allowedTransitions[donation.status]?.includes(status)) {
      return res.status(400).json({
        message: `Invalid donation status transition from ${donation.status} to ${status}.`,
      });
    }

    if (
      ['cancelled', 'expired'].includes(status) &&
      req.user.role === 'donor' &&
      ['collected', 'delivered'].includes(donation.status)
    ) {
      return res.status(400).json({
        message: 'Donations that have already been collected or delivered cannot be cancelled.',
      });
    }

    if (status === 'ngo_declined') {
      if (isExpired(donation)) {
        return res.status(400).json({ message: 'Expired food cannot be routed.' });
      }
      const areas = await CommunityArea.find({ isActive: true });
      donation.suggestedCommunityAreas = buildSuggestedAreas(
        areas,
        donation.pickupLocation?.coordinates?.coordinates,
        donation.pickupCity
      );
    }

    donation.status = status;
    donation.statusHistory.push({
      status,
      actor: req.user._id,
      actorRole: req.user.role,
      note: note || `Status updated to ${status}`,
    });
    await donation.save();

    if (['cancelled', 'expired'].includes(status)) {
      await PickupTask.updateMany(
        { donation: donation._id, status: { $in: ['open', 'accepted'] } },
        { $set: { status: 'cancelled' } }
      );
    }

    const populated = await Donation.findById(donation._id).populate(
      'suggestedCommunityAreas.area'
    );
    return res.json({ donation: populated });
  } catch (err) {
    return next(err);
  }
}

export async function approveCommunityDistribution(req, res, next) {
  try {
    const { communityAreaId, note } = req.body;
    if (!communityAreaId) {
      return res.status(400).json({ message: 'communityAreaId is required.' });
    }

    const existing = await Donation.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ message: 'Donation not found.' });
    }
    if (isExpired(existing)) {
      return res.status(400).json({
        message: 'This food donation has expired and cannot be distributed.',
      });
    }

    const area = await CommunityArea.findById(communityAreaId);
    if (!area || !area.isActive) {
      return res.status(404).json({ message: 'Community distribution area not found or inactive.' });
    }

    // Atomic update prevents concurrent duplicate routing/claims
    const donation = await Donation.findOneAndUpdate(
      {
        _id: req.params.id,
        status: { $in: ['ngo_declined', 'available'] },
        claimedByNgo: null,
        approvedCommunityArea: null,
        expiryTime: { $gt: new Date() },
      },
      {
        $set: {
          status: 'community_approved',
          routeType: 'community_route',
          approvedCommunityArea: area._id,
          approvedByCoordinator: req.user._id,
        },
        $push: {
          statusHistory: {
            status: 'community_approved',
            actor: req.user._id,
            actorRole: req.user.role,
            note: note || `Approved for community distribution at ${area.name} (${area.city})`,
          },
        },
      },
      { new: true }
    );

    if (!donation) {
      return res.status(409).json({
        message: 'Donation has already been claimed, approved, or expired.',
      });
    }

    const pickupCoords = donation.pickupLocation?.coordinates?.coordinates || [77.209, 28.6139];
    const dropoffCoords = area.coordinates?.coordinates || pickupCoords;
    const distanceKm = haversineDistanceKm(pickupCoords, dropoffCoords) ?? 0;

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
