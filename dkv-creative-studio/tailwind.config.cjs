module.exports = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#0b0c0e',
        panel: '#111316',
        elevated: '#181a1e',
        line: '#282b30',
        muted: '#91969f',
        accent: '#ff6b3d',
        'accent-soft': '#ff8b63',
        mint: '#86e0c2',
      },
      boxShadow: {
        panel: '0 24px 80px rgba(0,0,0,.28)',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
