import mongoose from 'mongoose';

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    actorRole: { type: String },
    note: { type: String, default: '' },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const donationSchema = new mongoose.Schema(
  {
    donor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    foodName: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: [
        'cooked_meals',
        'packaged_food',
        'bakery_dairy',
        'fruits_vegetables',
        'beverages',
        'mixed_surplus',
      ],
      default: 'cooked_meals',
    },
    quantity: {
      type: Number,
      required: true,
      min: 0.1,
    },
    unit: {
      type: String,
      enum: ['kg', 'liters', 'trays', 'boxes', 'plates', 'packets'],
      default: 'kg',
    },
    mealPackets: {
      type: Number,
      required: true,
      min: 1,
    },
    eventType: {
      type: String,
      enum: [
        'restaurant_daily',
        'wedding',
        'corporate_event',
        'community_feast',
        'household',
        'hotel_buffet',
      ],
      default: 'restaurant_daily',
    },
    preparationTime: {
      type: Date,
      required: true,
    },
    expiryTime: {
      type: Date,
      required: true,
    },
    pickupLocation: {
      address: { type: String, required: true, trim: true },
      landmark: { type: String, trim: true, default: '' },
      coordinates: {
        type: {
          type: String,
          enum: ['Point'],
          default: 'Point',
        },
        coordinates: {
          type: [Number], // [lng, lat]
          required: true,
        },
      },
    },
    pickupCity: {
      type: String,
      required: true,
      trim: true,
    },
    pickupInstructions: {
      type: String,
      trim: true,
      default: '',
    },
    allergens: {
      type: [String],
      default: [],
    },
    foodImage: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    routeType: {
      type: String,
      enum: ['unassigned', 'ngo_route', 'community_route'],
      default: 'unassigned',
    },
    status: {
      type: String,
      enum: [
        'available',
        'claimed_by_ngo',
        'ngo_declined',
        'community_approved',
        'pickup_assigned',
        'collected',
        'delivered',
        'expired',
        'cancelled',
      ],
      default: 'available',
    },
    claimedByNgo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    declinedByNgos: [
      {
        ngo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        reason: { type: String, trim: true, default: '' },
        declinedAt: { type: Date, default: Date.now },
      },
    ],
    suggestedCommunityAreas: [
      {
        area: { type: mongoose.Schema.Types.ObjectId, ref: 'CommunityArea' },
        distanceKm: { type: Number },
      },
    ],
    approvedCommunityArea: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CommunityArea',
      default: null,
    },
    approvedByCoordinator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
  },
  { timestamps: true }
);

donationSchema.index({ 'pickupLocation.coordinates': '2dsphere' });
donationSchema.index({ status: 1, pickupCity: 1, expiryTime: 1 });

export const Donation = mongoose.model('Donation', donationSchema);
