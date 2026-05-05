/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['DM Sans', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
        display: ['Syne', 'sans-serif'],
      },
      colors: {
        void: '#0a0a0f',
        surface: '#111118',
        panel: '#16161f',
        border: '#1e1e2e',
        muted: '#2a2a3d',
        accent: '#7c6af7',
        'accent-dim': '#5b52c4',
        'accent-glow': 'rgba(124,106,247,0.15)',
        jade: '#4fd8a0',
        'jade-dim': '#2aa872',
        coral: '#f76a6a',
        fog: '#8888aa',
        ghost: '#44445a',
      },
      boxShadow: {
        'accent-glow': '0 0 24px rgba(124,106,247,0.25)',
        'jade-glow': '0 0 16px rgba(79,216,160,0.2)',
      },
      animation: {
        'slide-up': 'slideUp 0.3s ease-out',
        'fade-in': 'fadeIn 0.25s ease-out',
        'pulse-dot': 'pulseDot 2s ease-in-out infinite',
        'shimmer': 'shimmer 1.5s ease-in-out infinite',
      },
      keyframes: {
        slideUp: {
          '0%': { transform: 'translateY(12px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        pulseDot: {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.4', transform: 'scale(0.85)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
    },
  },
  plugins: [],
}
