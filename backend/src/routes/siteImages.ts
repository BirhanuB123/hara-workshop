import { Router } from 'express';
import { prisma } from '../db.js';
import { asyncHandler } from '../lib/http.js';
import { iso } from '../lib/serialize.js';

export const siteImagesRouter = Router();

/**
 * GET /api/site-images/  ->  { "/images/categories/cover-metal-gates.jpg": "https://res.cloudinary.com/...", ... }
 * The frontend loads this once at start-up and swaps its built-in image paths for these URLs.
 * GET /api/site-images/?detail=1 returns the full rows (for a future admin screen).
 */
siteImagesRouter.get('/site-images', asyncHandler(async (req, res) => {
  const rows = await prisma.siteImage.findMany({ orderBy: { key: 'asc' } });
  res.set('Cache-Control', 'public, max-age=300, stale-while-revalidate=86400');
  if (req.query.detail) {
    res.json(rows.map((r) => ({ id: r.id, key: r.key, url: r.url, alt: r.alt, kind: r.kind, updated_at: iso(r.updated_at) })));
    return;
  }
  res.json(Object.fromEntries(rows.map((r) => [r.key, r.url])));
}));
