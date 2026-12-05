import dotenv from 'dotenv';

dotenv.config();

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';
const useInMemoryDb = process.env.USE_IN_MEMORY_DB === 'true';

const INSECURE_DEFAULTS = new Set([
  '',
  'annsetu_dev_secret_change_me',
  'annsetu_super_secret_jwt_key_change_in_prod',
  'replace_with_a_long_random_secret_before_production',
]);

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv,
  isProduction,
  mongoUri: (process.env.MONGO_URI || '').trim(),
  useInMemoryDb,
  seedDemoOnStart: process.env.SEED_DEMO_ON_START === 'true',
  jwtSecret: (process.env.JWT_SECRET || '').trim() || 'annsetu_dev_secret_change_me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: (process.env.CLIENT_URL || 'http://localhost:5173').trim(),
  cloudinary: {
    cloudName: (process.env.CLOUDINARY_CLOUD_NAME || '').trim(),
    apiKey: (process.env.CLOUDINARY_API_KEY || '').trim(),
    apiSecret: (process.env.CLOUDINARY_API_SECRET || '').trim(),
  },
};

export function validateStartupEnv() {
  if (env.isProduction) {
    if (env.useInMemoryDb) {
      throw new Error(
        'FATAL: USE_IN_MEMORY_DB=true is forbidden in production. Configure a persistent MONGO_URI (MongoDB Atlas).'
      );
    }
    if (!env.mongoUri) {
      throw new Error('FATAL: MONGO_URI is required in production.');
    }
    if (INSECURE_DEFAULTS.has(env.jwtSecret) || env.jwtSecret.length < 16) {
      throw new Error(
        'FATAL: A strong JWT_SECRET (16+ chars, non-default) must be set in production.'
      );
    }
  }
}
