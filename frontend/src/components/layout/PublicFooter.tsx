import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguageStore } from '../../store/languageStore';

export const PublicFooter: React.FC = () => {
  const { t } = useLanguageStore();
  const links = [
    { name: t('navigation.products'), path: '/products' },
    { name: t('navigation.services'), path: '/services' },
    { name: t('navigation.about'), path: '/about' },
    { name: t('navigation.contact'), path: '/contact' },
    { name: t('navigation.requestQuote'), path: '/request-quote' },
  ];

  return (
    <footer className="bg-brushed-steel text-forge-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <p className="font-display text-3xl text-white leading-none">Hara Workshop</p>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-forge-200">{t('home.heroTagline')}</p>
        </div>

        <nav aria-label="Footer" className="text-sm">
          {links.map((l) => (
            <Link
              key={l.path}
              to={l.path}
              className="flex items-center h-11 text-forge-200 hover:text-white transition-colors"
            >
              {l.name}
            </Link>
          ))}
        </nav>

        <address className="not-italic text-sm">
          <p className="py-2 leading-relaxed">{t('navigation.boleLocation')}</p>
          <a
            href="tel:+251926629999"
            className="flex items-center h-11 text-white font-semibold hover:text-brand-red-light transition-colors"
          >
            {t('navigation.phone')}
          </a>
          <a
            href="https://t.me/Manager_Samuel_A"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center h-11 text-forge-200 hover:text-white transition-colors"
          >
            {t('navigation.telegram')}
          </a>
          <p className="py-2 text-forge-400">{t('navigation.vatNotice')}</p>
        </address>
      </div>

      <div className="border-t border-forge-700">
        <p className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 text-xs text-forge-400">
          © {new Date().getFullYear()} Hara Workshop
        </p>
      </div>
    </footer>
  );
};
