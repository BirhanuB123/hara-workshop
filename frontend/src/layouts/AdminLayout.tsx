import React, { Suspense, useState } from 'react';
import { NavLink, Navigate, Outlet, useLocation } from 'react-router-dom';
import { ClipboardList, Hammer, LayoutDashboard, LogOut, Package } from 'lucide-react';
import { useAdminAuth } from '../store/adminAuthStore';
import { adminAuthApi } from '../services/adminApi';
import { Loading } from '../components/admin/ui';

const NAV = [
  { to: '/admin', end: true, label: 'Dashboard', Icon: LayoutDashboard },
  { to: '/admin/quotes', end: false, label: 'Quotes', Icon: ClipboardList },
  { to: '/admin/orders', end: false, label: 'Orders', Icon: Package },
  { to: '/admin/products', end: false, label: 'Products', Icon: Hammer },
];

/**
 * Gate and shell in one component, so the whole admin is a single lazy unit and the
 * guard cannot render a frame of chrome before the redirect decision is made.
 *
 * Tokens are in memory, so a hard refresh arrives here with nothing. Remember where the
 * user was headed and send them back after sign-in instead of dumping them on the
 * dashboard.
 */
export const AdminShell: React.FC = () => {
  const access = useAdminAuth((s) => s.access);
  const location = useLocation();
  if (!access) return <Navigate to="/admin/login" replace state={{ from: location }} />;
  return <AdminLayout />;
};

const AdminLayout: React.FC = () => {
  const user = useAdminAuth((s) => s.user);
  const [signingOut, setSigningOut] = useState(false);

  const signOut = async () => {
    setSigningOut(true);
    const { refresh, clear } = useAdminAuth.getState();
    // Revoke server-side so the refresh token cannot be replayed, but never block the
    // sign-out on it — the local session is cleared either way.
    if (refresh) await adminAuthApi.logout(refresh).catch(() => undefined);
    clear('You have been signed out.');
  };

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-2 h-12 px-3 sm:px-4 text-sm font-semibold border-b-2 whitespace-nowrap transition-colors ${
      isActive ? 'border-brand-red text-forge' : 'border-transparent text-forge-500 hover:text-forge'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-lime text-forge selection:bg-brand-red selection:text-white">
      <header className="sticky top-0 z-40 bg-lime/95 backdrop-blur border-b border-lime-300">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-baseline gap-2 min-w-0">
            <span className="font-display text-xl font-semibold tracking-tight leading-none">Hara</span>
            <span className="text-[11px] font-semibold tracking-[0.18em] text-forge-600 leading-none">ADMIN</span>
          </div>

          <div className="flex items-center gap-3 min-w-0">
            {user && (
              <span className="hidden sm:block text-sm text-forge-500 truncate max-w-[16rem]" title={user.email}>
                {user.name}
              </span>
            )}
            <button
              type="button"
              onClick={signOut}
              disabled={signingOut}
              className="inline-flex items-center gap-2 h-11 px-2 text-sm font-semibold text-forge-700 hover:text-brand-red transition-colors disabled:opacity-50"
            >
              <LogOut className="w-4 h-4" aria-hidden />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>

        <nav className="max-w-6xl mx-auto px-4 sm:px-6 flex gap-1 overflow-x-auto" aria-label="Admin sections">
          {NAV.map(({ to, end, label, Icon }) => (
            <NavLink key={to} to={to} end={end} className={navClass}>
              <Icon className="w-4 h-4" aria-hidden />
              {label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {/* Page components are lazy too. Boundary here rather than above the shell so a
            route change swaps the content and leaves the header and nav in place. */}
        <Suspense fallback={<Loading />}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
};
