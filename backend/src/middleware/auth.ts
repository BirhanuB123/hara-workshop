import type { Request } from 'express';
import { verifyAccess } from '../lib/tokens.js';

/**
 * Whether this request may see catalog rows that are hidden from the public
 * (`is_active = false`). Used by the products and services routes.
 *
 * This reads the signed access token and nothing else — no database round trip — because
 * it runs on the public catalog endpoints, which are the hottest paths on the API and the
 * ones most exposed to Neon cold starts. The cost of that choice is bounded: an account
 * demoted from ADMIN keeps this visibility until its access token expires, which is at
 * most 15 minutes (ACCESS_TTL_SECONDS), and the only thing it grants is *reading* inactive
 * catalog rows. Every endpoint that writes goes through `requireAdmin`, which does verify
 * the account against the database on every call.
 *
 * Anonymous visitors, expired tokens and malformed headers all fall through to false, so
 * the public site behaves exactly as before.
 */
export const isStaff = (req: Request): boolean => {
  const header = req.headers.authorization ?? '';
  if (!header.startsWith('Bearer ')) return false;
  try {
    return verifyAccess(header.slice(7)).role === 'ADMIN';
  } catch {
    return false;
  }
};
