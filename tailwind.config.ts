import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        paper: {
          50: '#FAF7F2',
          100: '#F3EDE2',
          200: '#E6DDD0',
          300: '#D4C7B4',
        },
        ink: {
          900: '#231F20',
          700: '#4A4340',
          500: '#786F6A',
        },
        terracotta: {
          600: '#B85D43',
          700: '#9A4A33',
          100: '#F5E5DF',
        },
        sage: {
          600: '#5E7261',
          100: '#E7EDE8',
        },
      },
      fontFamily: {
        serif: ['Georgia', 'Cambria', '"Times New Roman"', 'Times', 'serif'],
        sans: ['-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      borderRadius: {
        sm: '2px',
        DEFAULT: '4px',
        md: '6px',
      },
      boxShadow: {
        paper: '0 1px 3px rgba(35, 31, 32, 0.06), 0 1px 2px rgba(35, 31, 32, 0.04)',
        card: '0 4px 14px rgba(35, 31, 32, 0.08)',
      },
    },
  },
  plugins: [],
};

export default config;
