import mongoose from 'mongoose';

const communityAreaSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
    address: {
      type: String,
      required: true,
      trim: true,
    },
    landmark: {
      type: String,
      trim: true,
      default: '',
    },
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
    estimatedBeneficiaries: {
      type: Number,
      default: 100,
      min: 1,
    },
    priorityLevel: {
      type: String,
      enum: ['high', 'medium', 'normal'],
      default: 'medium',
    },
    preferredFoodTypes: {
      type: [String],
      default: ['cooked_meals', 'packaged_food'],
    },
    localPointOfContact: {
      name: { type: String, trim: true, default: '' },
      phone: { type: String, trim: true, default: '' },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    totalMealsReceived: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

communityAreaSchema.index({ coordinates: '2dsphere' });
communityAreaSchema.index({ city: 1, isActive: 1 });

export const CommunityArea = mongoose.model('CommunityArea', communityAreaSchema);
