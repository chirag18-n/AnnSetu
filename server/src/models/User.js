import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const pointSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point',
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      default: [77.209, 28.6139],
    },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ['donor', 'ngo', 'volunteer', 'coordinator'],
      required: true,
    },
    name: {
      type: String,
      trim: true,
      required: function isNameRequired() {
        return this.role !== 'ngo';
      },
    },
    organizationName: {
      type: String,
      trim: true,
      required: function isOrgRequired() {
        return this.role === 'ngo';
      },
    },
    donorType: {
      type: String,
      enum: ['restaurant_hotel', 'wedding_event', 'local_individual'],
      required: function isDonorTypeRequired() {
        return this.role === 'donor';
      },
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    address: {
      type: String,
      required: true,
      trim: true,
    },
    city: {
      type: String,
      trim: true,
      default: 'New Delhi',
    },
    coordinates: {
      type: pointSchema,
      default: () => ({ type: 'Point', coordinates: [77.209, 28.6139] }),
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    verificationStatus: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
      default: 'pending',
    },
    verificationNotes: {
      type: String,
      trim: true,
      default: '',
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    stats: {
      donationsCreated: { type: Number, default: 0 },
      mealsRescued: { type: Number, default: 0 },
      deliveriesCompleted: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

userSchema.index({ coordinates: '2dsphere' });
userSchema.index({ role: 1, city: 1, verificationStatus: 1 });

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('passwordHash')) return next();
  const salt = await bcrypt.genSalt(10);
  this.passwordHash = await bcrypt.hash(this.passwordHash, salt);
  return next();
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.passwordHash);
};

userSchema.methods.toSafeJSON = function toSafeJSON() {
  const obj = this.toObject();
  delete obj.passwordHash;
  return obj;
};

export const User = mongoose.model('User', userSchema);
