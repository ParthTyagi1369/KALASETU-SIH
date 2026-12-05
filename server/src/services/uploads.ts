import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import { env } from '../env.ts';
import { badRequest } from '../lib/http.ts';

fs.mkdirSync(env.uploadDir, { recursive: true });

const ALLOWED: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/avif': '.avif',
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, env.uploadDir),
  filename: (_req, file, cb) => {
    const ext = ALLOWED[file.mimetype] ?? path.extname(file.originalname).toLowerCase();
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

export const photoUpload = multer({
  storage,
  limits: { fileSize: env.maxUploadBytes, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED[file.mimetype]) {
      cb(badRequest(`Unsupported image type ${file.mimetype} — send JPEG, PNG, WebP or AVIF`));
      return;
    }
    cb(null, true);
  },
});

/** Path the browser fetches; the server mounts `uploadDir` at /uploads. */
export const publicUrl = (filename: string) => `/uploads/${filename}`;
