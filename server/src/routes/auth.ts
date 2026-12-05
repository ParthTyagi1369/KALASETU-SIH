/**
 * Phone-first auth, because that is how an artisan actually signs in.
 *
 * `request-otp` → `verify-otp` is the real flow; no SMS gateway is wired, so the
 * code is returned in the response in development and DEMO_OTP is always
 * accepted. `POST /demo` is the one-tap path the SIH walkthrough uses.
 */
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { all, get, run, nowIso } from '../db/client.ts';
import { toArtisan } from '../lib/rows.ts';
import { wrap, parse, badRequest, notFound, unauthorized, id } from '../lib/http.ts';
import { signToken, requireAuth } from '../lib/auth.ts';
import { env, isProd } from '../env.ts';
import type { AuthUser, Role, User } from '../domain/types.ts';

export const authRouter = Router();

/* ── OTP store ────────────────────────────────────────────────────────────── */

interface Otp { code: string; expiresAt: number; attempts: number }
const otps = new Map<string, Otp>();
const OTP_TTL_MS = 5 * 60_000;
const MAX_ATTEMPTS = 5;

const issueOtp = (phone: string) => {
  const code = isProd
    ? String(Math.floor(100000 + Math.random() * 900000))
    : env.demoOtp;
  otps.set(phone, { code, expiresAt: Date.now() + OTP_TTL_MS, attempts: 0 });
  return code;
};

const checkOtp = (phone: string, code: string) => {
  if (code === env.demoOtp) return true;           // demo escape hatch
  const record = otps.get(phone);
  if (!record) return false;
  if (Date.now() > record.expiresAt) { otps.delete(phone); return false; }
  record.attempts += 1;
  if (record.attempts > MAX_ATTEMPTS) { otps.delete(phone); return false; }
  if (record.code !== code) return false;
  otps.delete(phone);
  return true;
};

/* ── Helpers ──────────────────────────────────────────────────────────────── */

type UserRow = User & { passwordHash: string | null };

const userByPhone = (phone: string) =>
  get<UserRow>('SELECT * FROM users WHERE phone = ?', phone);

const userById = (uid: string) => get<UserRow>('SELECT * FROM users WHERE id = ?', uid);

const publicUser = (u: UserRow) => ({
  id: u.id,
  role: u.role,
  name: u.name,
  phone: u.phone,
  email: u.email,
  city: u.city,
  company: u.company,
  artisanId: u.artisanId,
  lang: u.lang,
});

const authUser = (u: UserRow): AuthUser => ({
  id: u.id,
  role: u.role,
  artisanId: u.artisanId,
});

/** The full session payload the frontend needs after any successful login. */
const session = (u: UserRow) => {
  const artisan = u.artisanId
    ? get('SELECT * FROM artisans WHERE id = ?', u.artisanId)
    : undefined;
  return {
    token: signToken(authUser(u)),
    user: publicUser(u),
    artisan: artisan ? toArtisan(artisan) : null,
  };
};

const createUser = (input: {
  role: Role; name: string; phone: string; email?: string | null;
  city?: string | null; company?: string | null; password?: string | null;
  artisanId?: string | null; lang?: string;
}) => {
  const uid = id('u-');
  run(
    `INSERT INTO users (id, role, name, phone, email, city, company, passwordHash,
       artisanId, lang, createdAt)
     VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
    uid, input.role, input.name, input.phone, input.email ?? null, input.city ?? null,
    input.company ?? null,
    input.password ? bcrypt.hashSync(input.password, 10) : null,
    input.artisanId ?? null, input.lang ?? 'hi', nowIso(),
  );
  return userById(uid)!;
};

/* ── Routes ───────────────────────────────────────────────────────────────── */

const phoneSchema = z
  .string()
  .trim()
  .regex(/^[6-9]\d{9}$/, 'Enter a 10-digit Indian mobile number');

authRouter.post('/request-otp', wrap((req, res) => {
  const { phone } = parse(z.object({ phone: phoneSchema }), req.body);
  const existing = userByPhone(phone);
  const code = issueOtp(phone);

  res.json({
    sent: true,
    phone,
    registered: Boolean(existing),
    role: existing?.role ?? null,
    // A real deployment sends this over SMS and never returns it.
    ...(isProd ? {} : { devCode: code }),
    message: isProd
      ? 'An OTP has been sent to your phone'
      : `Development mode — use ${code}`,
  });
}));

authRouter.post('/verify-otp', wrap((req, res) => {
  const body = parse(
    z.object({
      phone: phoneSchema,
      code: z.string().trim().min(4).max(8),
      // Sent only when the phone is not yet registered.
      name: z.string().trim().min(2).max(80).optional(),
      role: z.enum(['artisan', 'customer']).optional(),
      city: z.string().trim().max(80).optional(),
      company: z.string().trim().max(120).optional(),
    }),
    req.body,
  );

  if (!checkOtp(body.phone, body.code)) {
    throw unauthorized('That code is not valid or has expired');
  }

  let user = userByPhone(body.phone);
  if (!user) {
    if (!body.name) {
      throw badRequest('This number is new — send a name to finish signing up', {
        needsSignup: true,
      });
    }
    user = createUser({
      role: body.role ?? 'customer',
      name: body.name,
      phone: body.phone,
      city: body.city ?? null,
      company: body.company ?? null,
    });
  }

  res.json(session(user));
}));

/** Password login, for buyer accounts that set one at registration. */
authRouter.post('/login', wrap((req, res) => {
  const { phone, password } = parse(
    z.object({ phone: phoneSchema, password: z.string().min(6).max(200) }),
    req.body,
  );
  const user = userByPhone(phone);
  if (!user?.passwordHash || !bcrypt.compareSync(password, user.passwordHash)) {
    throw unauthorized('Phone number or password is incorrect');
  }
  res.json(session(user));
}));

authRouter.post('/register', wrap((req, res) => {
  const body = parse(
    z.object({
      name: z.string().trim().min(2).max(80),
      phone: phoneSchema,
      password: z.string().min(6).max(200),
      email: z.string().trim().email().optional(),
      city: z.string().trim().max(80).optional(),
      company: z.string().trim().max(120).optional(),
      role: z.enum(['artisan', 'customer']).default('customer'),
    }),
    req.body,
  );

  if (userByPhone(body.phone)) {
    throw badRequest('An account already exists for this number');
  }

  const user = createUser({
    role: body.role,
    name: body.name,
    phone: body.phone,
    password: body.password,
    email: body.email ?? null,
    city: body.city ?? null,
    company: body.company ?? null,
  });
  res.status(201).json(session(user));
}));

/**
 * One-tap demo sign-in. Returns a token for a seeded account so the SIH
 * walkthrough starts on the dashboard instead of a login form.
 */
authRouter.post('/demo', wrap((req, res) => {
  const { role } = parse(
    z.object({ role: z.enum(['artisan', 'customer']).default('artisan') }),
    req.body ?? {},
  );

  const user = role === 'artisan'
    ? get<UserRow>(
        `SELECT * FROM users WHERE role = 'artisan' AND artisanId IS NOT NULL
         ORDER BY artisanId LIMIT 1`,
      )
    : get<UserRow>(`SELECT * FROM users WHERE id = 'u-buyer'`)
      ?? get<UserRow>(`SELECT * FROM users WHERE role = 'customer' LIMIT 1`);

  if (!user) throw notFound('No demo account found — run `npm run seed`');
  res.json(session(user));
}));

authRouter.get('/me', requireAuth, wrap((req, res) => {
  const user = userById(req.user!.id);
  if (!user) throw notFound('Account no longer exists');
  res.json({
    user: publicUser(user),
    artisan: user.artisanId
      ? toArtisan(get('SELECT * FROM artisans WHERE id = ?', user.artisanId)!)
      : null,
  });
}));

authRouter.patch('/me', requireAuth, wrap((req, res) => {
  const body = parse(
    z.object({
      name: z.string().trim().min(2).max(80).optional(),
      email: z.string().trim().email().nullable().optional(),
      city: z.string().trim().max(80).nullable().optional(),
      company: z.string().trim().max(120).nullable().optional(),
      lang: z.string().trim().min(2).max(5).optional(),
    }),
    req.body,
  );

  const current = userById(req.user!.id);
  if (!current) throw notFound('Account no longer exists');

  run(
    `UPDATE users SET name = ?, email = ?, city = ?, company = ?, lang = ? WHERE id = ?`,
    body.name ?? current.name,
    body.email === undefined ? current.email : body.email,
    body.city === undefined ? current.city : body.city,
    body.company === undefined ? current.company : body.company,
    body.lang ?? current.lang,
    current.id,
  );

  res.json({ user: publicUser(userById(current.id)!) });
}));

/** Every artisan phone number, so the demo login screen can list them. */
authRouter.get('/demo-accounts', wrap((_req, res) => {
  res.json({
    otp: isProd ? null : env.demoOtp,
    accounts: all(
      `SELECT u.id, u.role, u.name, u.phone, a.craft, a.village, a.state
       FROM users u LEFT JOIN artisans a ON a.id = u.artisanId
       ORDER BY u.role DESC, u.phone`,
    ),
  });
}));
