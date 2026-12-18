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
          ivory: '#FAF7F2',
          cream: '#F4ECE1',
          sand: '#E8DDCF',
          plum: {
            DEFAULT: '#5B0868',
            dark: '#480653',
            soft: '#FAF5FF',
            border: '#E9D5FF'
          },
          gold: {
            DEFAULT: '#C5A880',
            light: '#EADBC8',
            dark: '#9F8055',
            rich: '#B59363'
          },
          charcoal: {
            DEFAULT: '#1A1918',
            soft: '#2D2B29',
            muted: '#635F59'
          },
          sage: '#586959',
          border: 'rgba(197, 168, 128, 0.25)'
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
