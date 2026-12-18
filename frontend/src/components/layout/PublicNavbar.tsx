import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Phone, Menu, X } from 'lucide-react';
import { useLanguageStore } from '../../store/languageStore';
import { LanguageSwitcher } from '../common/LanguageSwitcher';

export const PublicNavbar: React.FC = () => {
  const [open, setOpen] = useState(false);
  const { t } = useLanguageStore();
  const { pathname } = useLocation();
  const toggleRef = useRef<HTMLButtonElement>(null);

  const links = [
    { name: t('navigation.home'), path: '/' },
    { name: t('navigation.products'), path: '/products' },
    { name: t('navigation.services'), path: '/services' },
    { name: t('navigation.about'), path: '/about' },
    { name: t('navigation.contact'), path: '/contact' },
  ];

  // Close on navigation, so the panel never survives a route change.
  useEffect(() => setOpen(false), [pathname]);

  // Escape closes the panel and hands focus back to the button that opened it.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center h-16 text-[15px] font-medium border-b-2 transition-colors ${
      isActive ? 'border-brand-red text-forge' : 'border-transparent text-forge-700 hover:text-forge'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-lime/95 backdrop-blur border-b border-lime-300">
      <div className="max-w-7xl mx-auto h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-6">
        <Link to="/" className="flex items-baseline gap-2 shrink-0 h-16 py-5" aria-label="Hara Workshop">
          <span className="font-display text-2xl font-semibold tracking-tight leading-none">Hara</span>
          <span className="hidden sm:inline text-[11px] font-semibold tracking-[0.18em] text-forge-600 leading-none">
            WORKSHOP
          </span>
        </Link>

        <nav className="hidden lg:flex items-center gap-8" aria-label="Main">
          {links.map((l) => (
            <NavLink key={l.path} to={l.path} end={l.path === '/'} className={linkClass}>
              {l.name}
            </NavLink>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-5">
          <a
            href="tel:+251926629999"
            className="inline-flex items-center gap-2 h-11 text-sm text-forge-700 hover:text-brand-red transition-colors"
          >
            <Phone className="w-4 h-4" aria-hidden /> {t('navigation.phone')}
          </a>
          <LanguageSwitcher variant="inline" />
          <Link
            to="/request-quote"
            className="inline-flex items-center bg-brand-red hover:bg-brand-red-dark text-white text-sm font-semibold px-5 h-11 rounded-sm transition-colors"
          >
            {t('navigation.requestQuote')}
          </Link>
        </div>

        <button
          ref={toggleRef}
          type="button"
          className="lg:hidden -mr-2 w-11 h-11 inline-flex items-center justify-center"
          onClick={() => setOpen(!open)}
          aria-label={t('navigation.menu')}
          aria-expanded={open}
          aria-controls="mobile-nav"
        >
          {open ? <X className="w-6 h-6" aria-hidden /> : <Menu className="w-6 h-6" aria-hidden />}
        </button>
      </div>

      {open && (
        <div id="mobile-nav" className="lg:hidden border-t border-lime-300 bg-lime px-4 py-4">
          {/* The action comes first so it is reachable without scrolling the panel. */}
          <Link
            to="/request-quote"
            className="flex items-center justify-center bg-brand-red hover:bg-brand-red-dark text-white text-base font-semibold h-14 rounded-sm transition-colors"
          >
            {t('navigation.requestQuote')}
          </Link>

          <nav className="mt-2 divide-y divide-lime-300" aria-label="Main">
            {links.map((l) => (
              <NavLink
                key={l.path}
                to={l.path}
                end={l.path === '/'}
                className={({ isActive }) =>
                  `flex items-center h-14 font-display text-xl ${isActive ? 'text-brand-red' : 'text-forge'}`
                }
              >
                {l.name}
              </NavLink>
            ))}
          </nav>

          <div className="pt-4 flex items-center justify-between gap-4">
            <a
              href="tel:+251926629999"
              className="inline-flex items-center gap-2 h-11 text-sm font-semibold text-forge-700"
            >
              <Phone className="w-4 h-4" aria-hidden /> {t('navigation.phone')}
            </a>
            <LanguageSwitcher variant="inline" />
          </div>
        </div>
      )}
    </header>
  );
};
