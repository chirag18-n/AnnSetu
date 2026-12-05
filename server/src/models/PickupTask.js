import mongoose from 'mongoose';

const pickupTaskSchema = new mongoose.Schema(
  {
    donation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Donation',
      required: true,
      unique: true,
    },
    routeType: {
      type: String,
      enum: ['ngo_route', 'community_route'],
      required: true,
    },
    destinationType: {
      type: String,
      enum: ['ngo', 'community_area'],
      required: true,
    },
    destinationNgo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    destinationCommunityArea: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CommunityArea',
      default: null,
    },
    pickupAddress: {
      type: String,
      required: true,
      trim: true,
    },
    pickupCity: {
      type: String,
      required: true,
      trim: true,
    },
    pickupCoordinates: {
      type: [Number], // [lng, lat]
      required: true,
    },
    dropoffName: {
      type: String,
      required: true,
      trim: true,
    },
    dropoffAddress: {
      type: String,
      required: true,
      trim: true,
    },
    dropoffCoordinates: {
      type: [Number], // [lng, lat]
      required: true,
    },
    distanceKm: {
      type: Number,
      default: 0,
    },
    assignedVolunteer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    status: {
      type: String,
      enum: ['open', 'accepted', 'collected', 'delivered', 'cancelled'],
      default: 'open',
    },
    acceptedAt: { type: Date, default: null },
    collectedAt: { type: Date, default: null },
    deliveredAt: { type: Date, default: null },
    deliveryNotes: { type: String, trim: true, default: '' },
    packetsDelivered: { type: Number, default: 0 },
  },
  { timestamps: true }
);

pickupTaskSchema.index({ status: 1, pickupCity: 1 });
pickupTaskSchema.index({ assignedVolunteer: 1, status: 1 });

export const PickupTask = mongoose.model('PickupTask', pickupTaskSchema);
