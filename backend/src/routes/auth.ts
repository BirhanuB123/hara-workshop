import { Router } from 'express';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import { prisma } from '../db.js';
import { asyncHandler, clean } from '../lib/http.js';
import { fakeVerify, hashPassword, verifyPassword } from '../lib/password.js';
import { ACCESS_TTL_SECONDS, REFRESH_TTL_MS, hashToken, newRefreshToken, signAccess } from '../lib/tokens.js';
import { requireAdmin } from '../middleware/adminAuth.js';

export const authRouter = Router();

// Only FAILED sign-ins count: 8 wrong passwords per address+e-mail per 15 minutes.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 8, skipSuccessfulRequests: true, standardHeaders: true, legacyHeaders: false,
  keyGenerator: (req) => `${ipKeyGenerator(req.ip ?? '')}|${clean(req.body?.email).toLowerCase()}`,
  message: { detail: 'Too many failed attempts. Try again in 15 minutes.' },
});

const publicUser = (u: { id: string; email: string; first_name: string; last_name: string; role: string }) =>
  ({ id: u.id, email: u.email, name: `${u.first_name} ${u.last_name}`.trim() || u.email, role: u.role });

async function startSession(user: { id: string; role: string }, req: { ip?: string; headers: Record<string, unknown> }) {
  const refresh = newRefreshToken();
  await prisma.adminSession.create({
    data: { user_id: user.id, token_hash: hashToken(refresh), expires_at: new Date(Date.now() + REFRESH_TTL_MS), user_agent: String(req.headers['user-agent'] ?? '').slice(0, 300), ip_address: req.ip ?? '' },
  });
  return { access: signAccess(user.id, user.role), refresh, expires_in: ACCESS_TTL_SECONDS };
}

authRouter.post('/auth/login', loginLimiter, asyncHandler(async (req, res) => {
  const email = clean(req.body?.email).toLowerCase(), password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!email || !password) { res.status(400).json({ detail: 'Enter your e-mail and password.' }); return; }
  const user = await prisma.user.findUnique({ where: { email } });
  const ok = user ? await verifyPassword(password, user.password) : (await fakeVerify(password), false);
  if (!user || !ok || !user.is_active || user.role !== 'ADMIN') { res.status(401).json({ detail: 'Incorrect e-mail or password.' }); return; }
  await prisma.user.update({ where: { id: user.id }, data: { last_login: new Date() } });
  await prisma.adminSession.deleteMany({ where: { expires_at: { lt: new Date(Date.now() - 7 * 24 * 3600 * 1000) } } });
  res.json({ ...(await startSession(user, req)), user: publicUser(user) });
}));

/** Refresh tokens are single-use. Presenting an already-used one means it leaked, so every session of that user is revoked. */
authRouter.post('/auth/refresh', asyncHandler(async (req, res) => {
  const token = typeof req.body?.refresh === 'string' ? req.body.refresh : '';
  const session = token ? await prisma.adminSession.findUnique({ where: { token_hash: hashToken(token) } }) : null;
  if (!session) { res.status(401).json({ detail: 'Please sign in again.' }); return; }
  if (session.revoked_at) {
    await prisma.adminSession.updateMany({ where: { user_id: session.user_id, revoked_at: null }, data: { revoked_at: new Date() } });
    res.status(401).json({ detail: 'Please sign in again.' }); return;
  }
  const user = await prisma.user.findUnique({ where: { id: session.user_id } });
  if (session.expires_at < new Date() || !user || !user.is_active || user.role !== 'ADMIN') { res.status(401).json({ detail: 'Please sign in again.' }); return; }
  await prisma.adminSession.update({ where: { id: session.id }, data: { revoked_at: new Date(), last_used_at: new Date() } });
  res.json({ ...(await startSession(user, req)), user: publicUser(user) });
}));

authRouter.post('/auth/logout', asyncHandler(async (req, res) => {
  const token = typeof req.body?.refresh === 'string' ? req.body.refresh : '';
  if (token) await prisma.adminSession.updateMany({ where: { token_hash: hashToken(token), revoked_at: null }, data: { revoked_at: new Date() } });
  res.json({ detail: 'Signed out.' });
}));

authRouter.get('/auth/me', requireAdmin, (req, res) => { res.json(req.admin); });

authRouter.post('/auth/change-password', requireAdmin, asyncHandler(async (req, res) => {
  const current = typeof req.body?.current === 'string' ? req.body.current : '', next = typeof req.body?.new === 'string' ? req.body.new : '';
  const user = await prisma.user.findUniqueOrThrow({ where: { id: req.admin!.id } });
  if (!(await verifyPassword(current, user.password))) { res.status(400).json({ detail: 'Your current password is not correct.' }); return; }
  if (next.length < 10) { res.status(400).json({ detail: 'The new password must be at least 10 characters.' }); return; }
  if (next === current) { res.status(400).json({ detail: 'Choose a different password.' }); return; }
  await prisma.user.update({ where: { id: user.id }, data: { password: await hashPassword(next) } });
  await prisma.adminSession.updateMany({ where: { user_id: user.id, revoked_at: null }, data: { revoked_at: new Date() } });
  res.json({ detail: 'Password changed. Please sign in again.' });
}));
