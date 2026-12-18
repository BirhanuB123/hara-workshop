import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'gray' | 'red' | 'green' | 'blue' | 'yellow';
  size?: 'sm' | 'md';
  tone?: 'light' | 'dark';
  className?: string;
}

/**
 * Status chip. The colours stay semantic (stock, production, problem) rather
 * than decorative, so this is the one place other than the primary action where
 * colour carries meaning.
 */
export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'gray',
  size = 'md',
  tone = 'light',
  className = '',
}) => {
  /*
   * Only states that need attention carry colour. "In stock" and "made to
   * order" are both normal for a bespoke workshop, so they read as quiet
   * neutral chips and the label does the work — which keeps red reserved for
   * the primary action and keeps stock-looking badges off the public pages.
   */
  const lightVariants = {
    gray: 'bg-lime text-forge-700 border-lime-400',
    green: 'bg-lime text-forge-700 border-lime-400',
    blue: 'bg-lime text-forge-700 border-lime-400',
    yellow: 'bg-amber-50 text-amber-900 border-amber-200',
    red: 'bg-brand-red/10 text-brand-red-dark border-brand-red/25',
  };

  const darkVariants = {
    gray: 'bg-forge-800 text-forge-200 border-forge-700',
    red: 'bg-brand-red/20 text-brand-red-light border-brand-red/30',
    green: 'bg-emerald-950 text-emerald-300 border-emerald-800/60',
    blue: 'bg-blue-950 text-blue-300 border-blue-800/60',
    yellow: 'bg-amber-950 text-amber-300 border-amber-800/60',
  };

  const variants = tone === 'dark' ? darkVariants : lightVariants;

  const sizes = {
    sm: 'px-2 py-0.5 text-[11px]',
    md: 'px-2.5 py-1 text-xs font-semibold',
  };

  return (
    <span className={`inline-flex items-center rounded-sm border ${variants[variant]} ${sizes[size]} ${className}`}>
      {children}
    </span>
  );
};
