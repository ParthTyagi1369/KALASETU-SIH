import type { Request, RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../env.ts';
import { get } from '../db/client.ts';
import { forbidden, unauthorized } from './http.ts';
import type { AuthUser, Role } from '../domain/types.ts';

interface TokenPayload {
  sub: string;
  role: Role;
  artisanId: string | null;
}

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthUser;
  }
}

export const signToken = (u: AuthUser) =>
  jwt.sign(
    { sub: u.id, role: u.role, artisanId: u.artisanId } satisfies TokenPayload,
    env.jwtSecret,
    { expiresIn: env.jwtTtl as jwt.SignOptions['expiresIn'] },
  );

const readBearer = (req: Request) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token || null;
};

const verify = (token: string): AuthUser | null => {
  try {
    const payload = jwt.verify(token, env.jwtSecret) as TokenPayload;
    // Confirm the account still exists — a token outlives a deleted user.
    const row = get<{ id: string }>('SELECT id FROM users WHERE id = ?', payload.sub);
    if (!row) return null;
    return { id: payload.sub, role: payload.role, artisanId: payload.artisanId ?? null };
  } catch {
    return null;
  }
};

/** Attaches `req.user` when a valid token is present; never rejects. */
export const attachUser: RequestHandler = (req, _res, next) => {
  const token = readBearer(req);
  if (token) {
    const user = verify(token);
    if (user) req.user = user;
  }
  next();
};

/** Rejects the request unless a valid token is present. */
export const requireAuth: RequestHandler = (req, _res, next) => {
  if (!req.user) return next(unauthorized());
  next();
};

/** Rejects unless the caller is an artisan with a linked artisan profile. */
export const requireArtisan: RequestHandler = (req, _res, next) => {
  if (!req.user) return next(unauthorized());
  if (req.user.role !== 'artisan' || !req.user.artisanId) {
    return next(forbidden('This endpoint is for artisan accounts'));
  }
  next();
};

/**
 * The artisan id the caller may act on. Throws if the caller is not an artisan,
 * so route handlers can use it directly as the ownership key.
 */
export const callerArtisanId = (req: Request): string => {
  const artisanId = req.user?.artisanId;
  if (!artisanId) throw forbidden('This endpoint is for artisan accounts');
  return artisanId;
};
