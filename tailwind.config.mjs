/** @type {import('tailwindcss').Config} */
const config = {
  darkMode: ['class'],
  content: [
    './app/**/*.{js,ts,jsx,tsx}',
    './components/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      fontFamily:
        {
          sans: ['SF Pro Display', 'Plus Jakarta Sans', 'system-ui', 'sans-serif'],
          mono: ['IBM Plex Mono', 'ui-monospace', 'monospace'],
        },
      colors: {
        background: '#0B0D12',
        surface: '#12151D',
        sidebar: '#191D28',
        secondary: '#202431',
        elevated: '#292E3B',
        'primary-text': '#F5F6FA',
        'secondary-text': '#A2A8B6',
        muted: '#727989',
        border: 'rgba(255, 255, 255, 0.10)',
        amber: '#FFB547',
        orange: '#FF8C32',
        success: '#35D477',
        warning: '#F2B84B',
        error: '#F05B5B',
      },
      borderRadius: {
        sm: '6px',
        DEFAULT: '12px',
        lg: '20px',
        xl: '32px',
        '2xl': '48px',
      },
      boxShadow: {
        sm: '0 1px 2px 0 rgba(0, 0, 0, 0.3)',
        DEFAULT: '0 1px 3px 0 rgba(0, 0, 0, 0.3), 0 1px 2px 0 rgba(0, 0, 0, 0.15)',
        lg: '0 4px 6px -1px rgba(0, 0, 0, 0.3), 0 2px 4px -1px rgba(0, 0, 0, 0.2)',
        xl: '0 20px 25px -5px rgba(0, 0, 0, 0.5), 0 10px 10px -5px rgba(0, 0, 0, 0.3)',
        glass: '0 4px 20px rgba(0, 0, 0, 0.4)',
      },
      transitionTimingFunction: {
        smooth: 'cubic-bezier(0.4, 0, 0.2, 1)',
        spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      },
    },
  },
};

export default config;