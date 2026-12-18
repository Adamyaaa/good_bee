/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          ivory: '#FFFFFF',
          cream: '#F6F8F7',
          sand: '#FAF7F2',
          teal: {
            DEFAULT: '#0E6B5C',
            dark: '#0A5448',
            soft: '#EAF4F2',
            mist: '#F2F7F5'
          },
          gold: {
            DEFAULT: '#C5A880',
            light: '#EADBC8',
            dark: '#8C6D43',
            rich: '#B59363'
          },
          charcoal: {
            DEFAULT: '#181C1B',
            soft: '#272D2B',
            muted: '#555E5B'
          },
          sage: '#0E6B5C',
          border: 'rgba(24, 28, 27, 0.08)'
        }
      },
      fontFamily: {
        serif: ['"Outfit"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        editorial: ['"Outfit"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', '"Outfit"', 'system-ui', 'sans-serif']
      },
      letterSpacing: {
        'luxury': '0.22em',
        'subtle': '0.08em',
        'headline': '-0.02em'
      },
      boxShadow: {
        'luxury': '0 20px 40px -15px rgba(26, 25, 24, 0.07)',
        'gold-glow': '0 0 25px rgba(197, 168, 128, 0.25)'
      },
      spacing: {
        '18': '4.5rem',
      }
    },
  },
  plugins: [],
}
