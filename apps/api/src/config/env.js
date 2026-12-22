import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const rootEnvPath = path.resolve(currentDir, '../../../../.env');

dotenv.config({ path: rootEnvPath, quiet: true });

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';

const rawOrigins = process.env.WEB_ORIGIN || 'http://localhost:5173';
const webOrigins = rawOrigins
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

if (isProduction && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be set in production');
}

export const env = {
  nodeEnv,
  isProduction,
  port: Number(process.env.API_PORT || 4000),
  mongoUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || 'development-only-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  webOrigins,
  uploadDir: process.env.UPLOAD_DIR
    ? path.resolve(currentDir, '../../../../', process.env.UPLOAD_DIR)
    : path.resolve(currentDir, '../../uploads'),
  maxUploadBytes: Number(process.env.MAX_UPLOAD_BYTES || 8 * 1024 * 1024),
  publicBaseUrl: process.env.PUBLIC_BASE_URL || '',
};
