/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        cyber: {
          darkest: '#090d16',
          darker: '#0d1322',
          card: '#131b2e',
          border: '#1f2b48',
          accent: '#0284c7', // vibrant cyan/blue
          accentHover: '#0369a1',
          text: '#f8fafc',
          muted: '#94a3b8',
        },
        severity: {
          critical: '#ef4444', // red-500
          high: '#f97316',     // orange-500
          medium: '#eab308',   // yellow-500
          low: '#3b82f6',      // blue-500
          unrated: '#6b7280',  // gray-500
        }
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'Fira Code', 'Courier New', 'monospace'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
