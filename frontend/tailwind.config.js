/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        obsidian: '#03050C',
        navy: {
          950: '#050816',
          900: '#091024',
          800: '#0F1938',
          700: '#172554',
        },
        electric: {
          400: '#38BDF8',
          500: '#3B82F6',
          600: '#2563EB',
        },
        violet: {
          400: '#A78BFA',
          500: '#8B5CF6',
          600: '#7C3AED',
        },
      },
      boxShadow: {
        glow: '0 0 40px -12px rgba(59, 130, 246, 0.45)',
        violetGlow: '0 0 40px -12px rgba(139, 92, 246, 0.4)',
      },
    },
  },
  plugins: [],
}
