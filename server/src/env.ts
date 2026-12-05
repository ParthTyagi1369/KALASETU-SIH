import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(here, '..');

const num = (v: string | undefined, fallback: number) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: num(process.env.PORT, 4000),

  /** Comma-separated list of allowed browser origins. */
  corsOrigins: (process.env.CORS_ORIGIN ?? 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),

  dbFile: process.env.DB_FILE ?? path.join(ROOT, 'data', 'kalasetu.db'),
  uploadDir: process.env.UPLOAD_DIR ?? path.join(ROOT, 'uploads'),
  maxUploadBytes: num(process.env.MAX_UPLOAD_BYTES, 8 * 1024 * 1024),

  jwtSecret: process.env.JWT_SECRET ?? 'kalasetu-dev-secret-change-me',
  jwtTtl: process.env.JWT_TTL ?? '30d',

  /** Demo OTP accepted by /api/auth/verify-otp when no SMS gateway is wired. */
  demoOtp: process.env.DEMO_OTP ?? '123456',
};

export const isProd = env.nodeEnv === 'production';
