import { Router, type RequestHandler } from 'express';
import { webhookCallback } from 'grammy';
import { env } from '../config.js';
import { getBot } from '../bot/index.js';

export const telegramRouter = Router();

let handler: RequestHandler | null = null;

/** Telegram calls this URL for every message and button press. It must carry our secret header. */
telegramRouter.post(['/telegram/webhook', '/quotations/telegram-webhook'], (req, res, next) => {
  const bot = getBot();
  if (!bot) { res.status(503).json({ detail: 'Telegram bot is not configured.' }); return; }
  if (env.NODE_ENV === 'production' && !env.TELEGRAM_WEBHOOK_SECRET) {
    res.status(503).json({ detail: 'TELEGRAM_WEBHOOK_SECRET must be set in production.' }); return;
  }
  handler ??= webhookCallback(bot, 'express', { secretToken: env.TELEGRAM_WEBHOOK_SECRET || undefined }) as RequestHandler;
  handler(req, res, next);
});
