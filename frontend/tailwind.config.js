/** @type {import('tailwindcss').Config} */

/**
 * Four colour roles, taken from the materials the workshop actually works in:
 *
 *   forge  — charcoal steel. Body text, rules, dark sections. Carries all structure.
 *   timber — warm walnut. Secondary accent, used sparingly as a material cue.
 *   lime   — pale neutral. Page background, raised surfaces, hairlines.
 *   brand  — #C5161D. The single accent. Primary action and the active nav state only.
 *
 * Contrast on the lime (#EDEBE6) page background:
 *   forge      18.2:1   forge-700  10.1:1   forge-500  5.2:1   brand-red  5.1:1
 *   forge-400   2.7:1 — dark backgrounds only, never body text on lime.
 */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          red: '#C5161D',
          'red-dark': '#9E1218',
          'red-light': '#E5383B',
        },
        forge: {
          DEFAULT: '#1A1C1E',
          900: '#111315',
          800: '#24272A',
          700: '#33373B',
          600: '#474C51',
          500: '#5C6168',
          400: '#8B9096',
          300: '#A9AEB3',
          200: '#C9CCCF',
          100: '#E3E5E7',
        },
        timber: {
          DEFAULT: '#4A2F1D',
          600: '#6B4429',
          300: '#B58B62',
          100: '#E6D6C3',
        },
        /*
         * NOTE: this name collides with Tailwind's built-in `lime` (a bright
         * green). `extend` deep-merges, so any shade left undefined here would
         * silently fall through to that green. The full ramp is spelled out so
         * there is no green left to fall through to.
         */
        lime: {
          DEFAULT: '#EDEBE6',
          50: '#F7F6F3',
          100: '#F2F0EC',
          200: '#EDEBE6',
          300: '#D9D6CE',
          400: '#C2BEB4',
          500: '#A8A399',
          600: '#8A857B',
          700: '#6B6760',
          800: '#4A4742',
          900: '#2C2A27',
          950: '#1C1B19',
        },
      },
      borderWidth: {
        '3': '3px',
      },
      boxShadow: {
        'xs': '0 1px 2px 0 rgb(0 0 0 / 0.05)',
      },
      backdropBlur: {
        'xs': '2px',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(4px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        // The one entrance animation on the site. Everything else is a hover transition.
        fadeIn: 'fadeIn 0.45s cubic-bezier(.2,.6,.3,1) both',
      },
      fontFamily: {
        display: ['Newsreader', 'Noto Serif Ethiopic', 'Georgia', 'serif'],
        body: ['Hanken Grotesk', 'Noto Sans Ethiopic', 'system-ui', 'sans-serif'],
        sans: ['Hanken Grotesk', 'Noto Sans Ethiopic', 'system-ui', '-apple-system', 'sans-serif'],
        amharic: ['Noto Sans Ethiopic', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
