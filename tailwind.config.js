import colors from 'tailwindcss/colors'

// Text needs a contrast of 4.5:1 on our light backgrounds (WCAG AA). The 400 to 600 shades are below it,
// so as a text colour they give a darker one; backgrounds and borders keep theirs. Checked by e2e/contrast.spec.ts.
const dark = (shade) => ({ 400: shade, 500: shade, 600: shade })

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{vue,js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      // Side space of a page of lists or forms: its content stays within 80rem, centred, on a large screen.
      padding: { page: 'max(1.5rem, calc((100% - 80rem) / 2))' },
      textColor: {
        gray:  { 400: '#686f7d', 500: colors.gray[600] },
        brand: dark('#0369a1'),
        ...Object.fromEntries(
          ['red', 'orange', 'amber', 'green', 'emerald', 'blue', 'indigo', 'violet', 'purple', 'rose']
            .map((hue) => [hue, dark(colors[hue][700])]),
        ),
      },
      colors: {
        brand: {
          50:  '#f0f9ff',
          100: '#e0f2fe',
          200: '#bae6fd',
          300: '#7dd3fc',
          400: '#38bdf8',
          500: '#0ea5e9',
          600: '#0284c7',
          700: '#0369a1',
          800: '#075985',
          900: '#0c4a6e',
          950: '#082f49',
        },
      },
    },
  },
  plugins: [],
}
