/**
 * Moves the images in frontend/public out of the frontend and into Cloudinary + the database.
 *
 *   npm run images:migrate -- ../frontend/public --dry     # list what would happen, no network
 *   npm run images:migrate -- ../frontend/public           # upload + write rows
 *
 * For every image under public/images (plus the two logos) it:
 *   1. uploads the file to Cloudinary (public id: site/<path without extension>), resized to max 1600px wide,
 *   2. stores   key = the original path (e.g. /images/services/WRD-005.jpg)   url = the Cloudinary URL   in `site_images`,
 *   3. if the file is named after a product SKU (WRD-005.jpg) and that product has no photo yet, adds it to `products_productimage`.
 * Safe to re-run: existing keys are updated, existing product photos are left alone.
 */
import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { v2 as cloudinary } from 'cloudinary';
import { prisma } from '../src/db.js';

const root = process.argv[2];
const dry = process.argv.includes('--dry');
const noLink = process.argv.includes('--no-link');
if (!root || !fs.existsSync(path.join(root, 'images'))) {
  console.error('Usage: npm run images:migrate -- <path to frontend/public> [--dry] [--no-link]');
  process.exit(1);
}
if (!dry && !(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET)) {
  console.error('Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET (or use --dry).');
  process.exit(1);
}
cloudinary.config({ cloud_name: process.env.CLOUDINARY_CLOUD_NAME, api_key: process.env.CLOUDINARY_API_KEY, api_secret: process.env.CLOUDINARY_API_SECRET, secure: true });

const IMG = /\.(jpe?g|png|webp|avif)$/i;
const files: string[] = [];
(function walk(d: string) {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const full = path.join(d, f.name);
    if (f.isDirectory()) walk(full); else if (IMG.test(f.name)) files.push(full);
  }
})(path.join(root, 'images'));
for (const logo of ['hara-official-logo.png', 'hara-logo-transparent.png']) if (fs.existsSync(path.join(root, logo))) files.push(path.join(root, logo));

const keyOf = (f: string) => '/' + path.relative(root, f).split(path.sep).join('/');
const kindOf = (key: string) =>
  key.includes('logo') ? 'logo' : key.includes('/backgrounds/') ? 'background' : key.includes('/categories/') ? 'cover'
  : /\/services\/service-/.test(key) ? 'service' : /\/services\/[A-Za-z]{3}-\d{3}\./.test(key) ? 'product' : 'other';
const skuOf = (key: string) => /\/images\/services\/([A-Za-z]{3}-\d{3})\.[a-z]+$/i.exec(key)?.[1]?.toUpperCase() ?? null;

const totalMb = files.reduce((n, f) => n + fs.statSync(f).size, 0) / 1048576;
console.log(`${files.length} images, ${totalMb.toFixed(1)} MB${dry ? ' (dry run)' : ''}`);

let done = 0, failed = 0, linked = 0;
const queue = [...files];
async function worker() {
  for (let f = queue.shift(); f; f = queue.shift()) {
    const key = keyOf(f), kind = kindOf(key), sku = skuOf(key);
    if (dry) { console.log(`  ${kind.padEnd(10)} ${key}${sku ? `  (sku ${sku})` : ''}`); done++; continue; }
    try {
      const publicId = 'site' + key.replace(/\.[^.]+$/, '');
      const up = await cloudinary.uploader.upload(f, { public_id: publicId, overwrite: true, resource_type: 'image', invalidate: true });
      const url = cloudinary.url(up.public_id, { version: up.version, secure: true, transformation: [{ width: 1600, crop: 'limit' }, { fetch_format: 'auto', quality: 'auto' }] });
      await prisma.siteImage.upsert({ where: { key }, update: { url, kind }, create: { key, url, kind, alt: path.basename(key) } });
      if (sku && !noLink) {
        const product = await prisma.product.findFirst({ where: { sku: { equals: sku, mode: 'insensitive' } }, include: { _count: { select: { images: true } } } });
        if (product && product._count.images === 0) {
          await prisma.productImage.create({ data: { product: { connect: { id: product.id } }, image: url, is_primary: true } });
          linked++;
        }
      }
      done++; console.log('uploaded', key);
    } catch (e) { failed++; console.error('FAILED  ', key, (e as Error).message); }
  }
}
await Promise.all(Array.from({ length: dry ? 1 : 4 }, worker));
console.log(`Done: ${done} ${dry ? 'listed' : 'uploaded'}, ${failed} failed${noLink || dry ? '' : `, ${linked} product photos linked`}.`);
await prisma.$disconnect();
