import React from 'react';
import { useLanguageStore } from '../../store/languageStore';

interface LanguageSwitcherProps {
  variant?: 'inline' | 'compact' | 'pill' | 'header';
  theme?: 'light' | 'dark';
  className?: string;
}

/**
 * Two real buttons rather than a dropdown — there are only two languages, and a
 * visible pair is one tap instead of two. The current language is marked with
 * aria-current so it is announced, not just coloured.
 */
export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({
  theme = 'light',
  className = '',
}) => {
  const { language, setLanguage } = useLanguageStore();
  const isDark = theme === 'dark';

  const base = 'inline-flex items-center h-11 px-2 text-sm font-semibold transition-colors';
  const on = isDark ? 'text-white' : 'text-forge';
  const off = isDark ? 'text-forge-400 hover:text-white' : 'text-forge-500 hover:text-forge';

  return (
    <div className={`inline-flex items-center ${className}`}>
      <button
        type="button"
        onClick={() => setLanguage('en')}
        className={`${base} ${language === 'en' ? on : off}`}
        aria-current={language === 'en' ? 'true' : undefined}
        aria-label="Switch to English"
      >
        English
      </button>
      <span aria-hidden className={isDark ? 'text-forge-600' : 'text-lime-400'}>
        /
      </span>
      <button
        type="button"
        onClick={() => setLanguage('am')}
        className={`${base} font-amharic ${language === 'am' ? on : off}`}
        aria-current={language === 'am' ? 'true' : undefined}
        aria-label="ወደ አማርኛ ቀይር"
      >
        አማርኛ
      </button>
    </div>
  );
};
