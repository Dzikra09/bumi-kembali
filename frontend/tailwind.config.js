/** @type {import('tailwindcss').Config} */
// Token warna, radius, dan fontFamily disalin persis dari Design_System.md Bagian 10.
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      screens: {
        ponsel: '360px',
        tablet: '768px',
        desktop: '1024px',
        'desktop-lebar': '1280px',
      },
      colors: {
        krem: {
          50: '#FCF9F1',
          100: '#F6F3EB',
          200: '#F0EEE6',
        },
        hijau: {
          50: '#E6F4EA',
          200: '#AFF0CC',
          500: '#2F6B4F',
          700: '#125238',
          900: '#0B3B29',
        },
        oranye: {
          100: '#FDF0E9',
          300: '#EEB98C',
          500: '#E8873A',
          700: '#954A00',
        },
        merah: {
          100: '#FFF4F3',
          700: '#BA1A1A',
        },
        abu: {
          100: '#EAE7DF',
          700: '#6B6760',
        },
        teks: {
          900: '#1F1D1A',
          600: '#55524B',
          400: '#8A8678',
        },
      },
      borderRadius: {
        kecil: '8px',
        sedang: '12px',
        besar: '16px',
        xbesar: '24px',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'sans-serif'],
      },
      boxShadow: {
        'elevasi-0': 'none',
        'elevasi-1': '0 2px 8px rgba(18,82,56,0.08)',
      },
    },
  },
  plugins: [],
};
