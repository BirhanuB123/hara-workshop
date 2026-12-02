import { env } from '../config.js';
import { prisma } from '../db.js';

export type Role = 'admin' | 'staff' | null;

/** Admins from TELEGRAM_ADMIN_IDS always work; everyone else must be an active row in bot_staff. */
export async function roleOf(telegramId: number | string): Promise<Role> {
  const id = String(telegramId);
  if (env.TELEGRAM_ADMIN_IDS.split(',').map((s) => s.trim()).filter(Boolean).includes(id)) return 'admin';
  const row = await prisma.botStaff.findUnique({ where: { telegram_id: id } });
  if (!row || !row.is_active) return null;
  return row.role === 'admin' ? 'admin' : 'staff';
}
export const isEnvAdmin = (id: string) => env.TELEGRAM_ADMIN_IDS.split(',').map((s) => s.trim()).includes(id);
