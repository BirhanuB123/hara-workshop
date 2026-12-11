/**
 * Create (or promote) an admin account for the web admin.
 *   npm run admin:create -- boss@example.com "Samuel A"            -> prints a generated password once
 *   npm run admin:create -- boss@example.com "Samuel A" 'MyLongPass1' -> uses the password you give
 *   add --reset to set a new password for an account that already exists
 */
import 'dotenv/config';
import crypto from 'node:crypto';
import { prisma } from '../src/db.js';
import { hashPassword } from '../src/lib/password.js';

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const reset = process.argv.includes('--reset');
const [emailRaw, nameRaw, given] = args;
if (!emailRaw?.includes('@')) { console.error('Usage: npm run admin:create -- email "Full Name" [password] [--reset]'); process.exit(1); }
const email = emailRaw.toLowerCase();
const [first, ...rest] = (nameRaw || email.split('@')[0]).split(' ');
if (given && given.length < 10) { console.error('Password must be at least 10 characters.'); process.exit(1); }

const existing = await prisma.user.findUnique({ where: { email } });
const password = given ?? crypto.randomBytes(12).toString('base64url');
if (existing && !reset) {
  await prisma.user.update({ where: { id: existing.id }, data: { role: 'ADMIN', is_staff: true, is_active: true } });
  console.log(`${email} already exists: now an active ADMIN. Password unchanged (use --reset to set a new one).`);
} else if (existing) {
  await prisma.user.update({ where: { id: existing.id }, data: { role: 'ADMIN', is_staff: true, is_active: true, password: await hashPassword(password) } });
  await prisma.adminSession.updateMany({ where: { user_id: existing.id, revoked_at: null }, data: { revoked_at: new Date() } });
  console.log(`Password reset for ${email}.${given ? '' : `\nNew password (shown once): ${password}`}`);
} else {
  await prisma.user.create({ data: { email, first_name: first, last_name: rest.join(' '), role: 'ADMIN', is_staff: true, is_active: true, password: await hashPassword(password) } });
  console.log(`Admin created: ${email}${given ? '' : `\nPassword (shown once): ${password}`}`);
}
await prisma.$disconnect();
