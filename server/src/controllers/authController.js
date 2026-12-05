import { User } from '../models/User.js';
import { signToken } from '../middleware/auth.js';
import { resolveCoordinates } from '../utils/geo.js';

const PUBLIC_ROLES = new Set(['donor', 'ngo', 'volunteer']);
const VALID_DONOR_TYPES = new Set(['restaurant_hotel', 'wedding_event', 'local_individual']);
const DISALLOWED_ID_FIELDS = ['governmentId', 'aadhaar', 'aadhar', 'pan', 'passport', 'idNumber', 'idPhoto'];

function hasDisallowedIdFields(body = {}) {
  return DISALLOWED_ID_FIELDS.some((field) => body[field] !== undefined && body[field] !== '');
}

export async function register(req, res, next) {
  try {
    if (hasDisallowedIdFields(req.body)) {
      return res.status(400).json({
        message: 'Government ID numbers and ID photographs are not collected by AnnSetu.',
      });
    }

    const {
      role,
      name,
      organizationName,
      donorType,
      email,
      phone,
      address,
      city,
      lat,
      lng,
      password,
    } = req.body;

    if (!PUBLIC_ROLES.has(role)) {
      return res.status(400).json({
        message: 'Role must be one of donor, ngo, or volunteer.',
      });
    }

    if (!email || !phone || !address || !password) {
      return res.status(400).json({
        message: 'Email, phone, address, and password are required.',
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) {
      return res.status(400).json({ message: 'Please provide a valid email address.' });
    }

    if (String(password).length < 6) {
      return res.status(400).json({
        message: 'Password must be at least 6 characters long.',
      });
    }

    if (role === 'donor') {
      if (!name) {
        return res.status(400).json({ message: 'Donor name is required.' });
      }
      if (!VALID_DONOR_TYPES.has(donorType)) {
        return res.status(400).json({
          message: 'Donor type must be restaurant_hotel, wedding_event, or local_individual.',
        });
      }
      if (donorType !== 'local_individual' && !organizationName) {
        return res.status(400).json({
          message: 'Organization / venue name is required for restaurants, hotels, and events.',
        });
      }
    }

    if (role === 'ngo' && !organizationName) {
      return res.status(400).json({ message: 'Organization name is required for NGOs.' });
    }

    if (role === 'volunteer' && !name) {
      return res.status(400).json({ message: 'Volunteer name is required.' });
    }

    const existing = await User.findOne({ email: String(email).trim().toLowerCase() });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const resolvedCity = (city || '').trim() || 'New Delhi';
    const coords = resolveCoordinates({ lat, lng, city: resolvedCity, address });

    const user = await User.create({
      role,
      name: role === 'ngo' ? (name || organizationName).trim() : name.trim(),
      organizationName: organizationName ? organizationName.trim() : '',
      donorType: role === 'donor' ? donorType : undefined,
      email: String(email).trim().toLowerCase(),
      phone: phone.trim(),
      address: address.trim(),
      city: resolvedCity,
      coordinates: {
        type: 'Point',
        coordinates: coords,
      },
      passwordHash: password,
      verificationStatus: 'pending',
    });

    const token = signToken(user);
    return res.status(201).json({
      token,
      user: user.toSafeJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: String(email).trim().toLowerCase() }).select(
      '+passwordHash'
    );
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = signToken(user);
    return res.json({
      token,
      user: user.toSafeJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

export async function getMe(req, res) {
  return res.json({ user: req.user.toSafeJSON() });
}

export async function listUsers(req, res, next) {
  try {
    const { role, verificationStatus, city } = req.query;
    const filter = {};
    if (role) filter.role = role;
    if (verificationStatus) filter.verificationStatus = verificationStatus;
    if (city) filter.city = new RegExp(`^${city.trim()}$`, 'i');

    const users = await User.find(filter).sort({ createdAt: -1 });
    return res.json({ users: users.map((u) => u.toSafeJSON()) });
  } catch (err) {
    return next(err);
  }
}

export async function updateVerificationStatus(req, res, next) {
  try {
    const { verificationStatus, verificationNotes } = req.body;
    if (!['pending', 'verified', 'rejected'].includes(verificationStatus)) {
      return res.status(400).json({
        message: 'verificationStatus must be pending, verified, or rejected.',
      });
    }

    const target = await User.findById(req.params.id);
    if (!target) {
      return res.status(404).json({ message: 'User not found.' });
    }
    if (target.role === 'coordinator') {
      return res.status(403).json({
        message: 'Coordinator accounts cannot be modified via verification endpoint.',
      });
    }

    target.verificationStatus = verificationStatus;
    if (verificationNotes !== undefined) {
      target.verificationNotes = String(verificationNotes).trim();
    }
    await target.save();

    return res.json({ user: target.toSafeJSON() });
  } catch (err) {
    return next(err);
  }
}
