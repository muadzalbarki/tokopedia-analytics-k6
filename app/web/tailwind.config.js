/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#F8FAFC',
        surface: '#FFFFFF',
        subtle: '#F1F5F9',
        line: '#E2E8F0',
        ink: '#0F172A',
        muted: '#475569',
        placeholder: '#94A3B8',
        primary: {
          DEFAULT: '#4F46E5',
          hover: '#4338CA',
          tint: '#EEF2FF',
          ring: '#C7D2FE',
        },
        positive: {
          DEFAULT: '#10B981',
          bg: '#ECFDF5',
          text: '#065F46',
        },
        caution: {
          DEFAULT: '#F59E0B',
          bg: '#FFFBEB',
          text: '#92400E',
        },
        negative: {
          DEFAULT: '#EF4444',
          bg: '#FEF2F2',
          text: '#991B1B',
        },
      },
      fontFamily: {
        heading: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        body: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 3px 0 rgba(15, 23, 42, 0.04)',
        float: '0 10px 15px -3px rgba(15, 23, 42, 0.08), 0 4px 6px -4px rgba(15, 23, 42, 0.04)',
      },
      borderRadius: {
        card: '0.75rem',
        control: '0.5rem',
      },
    },
  },
  plugins: [],
}
