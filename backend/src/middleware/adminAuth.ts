import type { RequestHandler } from 'express';
import { prisma } from '../db.js';
import { asyncHandler } from '../lib/http.js';
import { verifyAccess } from '../lib/tokens.js';

export type AdminUser = { id: string; email: string; name: string };
declare global { namespace Express { interface Request { admin?: AdminUser } } }

/** Every admin request: valid access token AND the account is still an active ADMIN in the database. */
export const requireAdmin: RequestHandler = asyncHandler(async (req, res, next) => {
  // More than one router declares this guard, and a request can pass through several of
  // them before a route matches. Verifying once per request keeps that from costing a
  // database round trip each time, while leaving every router independently protected —
  // no router relies on another having run first.
  if (req.admin) { next(); return; }
  const header = req.headers.authorization ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  let sub = '';
  try { sub = verifyAccess(token).sub; } catch { res.status(401).json({ detail: 'Authentication required.' }); return; }
  const user = await prisma.user.findUnique({ where: { id: sub } });
  if (!user || !user.is_active || user.role !== 'ADMIN') { res.status(401).json({ detail: 'Authentication required.' }); return; }
  req.admin = { id: user.id, email: user.email, name: `${user.first_name} ${user.last_name}`.trim() || user.email };
  next();
});
