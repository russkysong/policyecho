import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        /* Print palette. `ink` runs from text (50) down to paper (950). */
        ink: {
          50: '#0c0b08',
          100: '#17150f',
          200: '#25221a',
          300: '#3a362c',
          400: '#4d483d',
          500: '#5c574d',
          600: '#69645a',
          700: '#b5afa2',
          800: '#cfcac0',
          900: '#e9e6df',
          950: '#ffffff',
        },
        vault: {
          base: '#ffffff',
          surface: '#faf9f6',
          elevated: '#faf9f6',
          highlight: '#f2f0ea',
        },
        signal: {
          primary: '#a3201a',   /* matched wording, hover, focus */
          secondary: '#6b5518',
          success: '#2f5d3a',
          warning: '#8a4b12',
          danger: '#a3201a',
          muted: '#69645a',
        },
      },
      fontFamily: {
        /* One text face for both scripts' pages: STIX for Latin, Noto Serif for Hangul. */
        sans: ['var(--font-stix)', 'var(--font-noto-serif-kr)', 'Georgia', 'AppleMyungjo', 'serif'],
        display: ['var(--font-stix)', 'var(--font-noto-serif-kr)', 'Georgia', 'AppleMyungjo', 'serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      fontSize: {
        /* STIX has a small x-height, so the small sizes sit above Tailwind's defaults. */
        xs: ['0.8125rem', { lineHeight: '1.2rem' }],
        sm: ['0.9375rem', { lineHeight: '1.45rem' }],
        base: ['1.0625rem', { lineHeight: '1.65rem' }],
      },
      boxShadow: {
        panel: '0 8px 28px rgba(23,21,15,0.14)',
      },
      animation: {
        'fade-in': 'fadeIn 0.15s cubic-bezier(0.23, 1, 0.32, 1) forwards',
      },
      keyframes: {
        fadeIn: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
      },
    },
  },
  plugins: [],
};

export default config;
