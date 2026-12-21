import { create } from 'zustand';
import type { AdminSession, AdminUser } from '../types/admin';

/**
 * Admin tokens live in memory and nowhere else — not localStorage, not sessionStorage,
 * not a cookie.
 *
 * The trade: a hard refresh (F5) signs you out, because there is nothing to read the
 * session back from. What it buys: script injected into the admin origin has no stored
 * token to lift, and a shared workshop computer keeps no session behind once the tab is
 * closed. The public api.ts already clears legacy `access_token`/`refresh_token` keys on
 * every load, so nothing here should ever put them back.
 *
 * `notice` carries the reason a session ended across the redirect to /admin/login, so an
 * expiry can be explained instead of looking like a random logout.
 */
interface AdminAuthState {
  access: string | null;
  refresh: string | null;
  user: AdminUser | null;
  notice: string | null;
  setSession: (session: AdminSession) => void;
  setNotice: (notice: string | null) => void;
  clear: (notice?: string | null) => void;
}

export const useAdminAuth = create<AdminAuthState>((set) => ({
  access: null,
  refresh: null,
  user: null,
  notice: null,

  setSession: (session) =>
    set({
      access: session.access,
      refresh: session.refresh,
      user: session.user,
      notice: null,
    }),

  setNotice: (notice) => set({ notice }),

  clear: (notice = null) => set({ access: null, refresh: null, user: null, notice }),
}));

/** Read outside React (interceptors, event handlers) without subscribing to the store. */
export const adminAuthState = () => useAdminAuth.getState();
