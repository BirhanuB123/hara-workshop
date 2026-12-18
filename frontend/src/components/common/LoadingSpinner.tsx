import React from 'react';

interface LoadingSpinnerProps {
  text?: string;
  tone?: 'light' | 'dark';
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  text = 'Loading workshop data...',
  tone = 'light',
}) => {
  const isDark = tone === 'dark';
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center py-24 text-center gap-4"
    >
      <div
        className={`w-10 h-10 border-3 border-t-brand-red rounded-full animate-spin ${
          isDark ? 'border-forge-700' : 'border-lime-300'
        }`}
      />
      <span className={`text-sm ${isDark ? 'text-forge-400' : 'text-forge-500'}`}>{text}</span>
    </div>
  );
};
