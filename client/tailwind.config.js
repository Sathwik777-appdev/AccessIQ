/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      boxShadow: {
        '2xs': '0 1px 2px 0 rgba(15, 23, 42, 0.04)',
        xs: '0 1px 3px 0 rgba(15, 23, 42, 0.06), 0 1px 2px -1px rgba(15, 23, 42, 0.04)',
        // Layered, physically-plausible elevation scale (ambient + key light)
        card: '0 0 0 1px rgba(15, 23, 42, 0.04), 0 1px 2px rgba(15, 23, 42, 0.04), 0 2px 4px rgba(15, 23, 42, 0.03), 0 8px 16px -4px rgba(15, 23, 42, 0.05)',
        'card-hover': '0 0 0 1px rgba(15, 23, 42, 0.05), 0 2px 4px rgba(15, 23, 42, 0.05), 0 8px 16px -4px rgba(15, 23, 42, 0.07), 0 20px 32px -12px rgba(15, 23, 42, 0.12)',
        elevated: '0 0 0 1px rgba(15, 23, 42, 0.05), 0 4px 8px rgba(15, 23, 42, 0.05), 0 16px 32px -8px rgba(15, 23, 42, 0.12), 0 32px 64px -24px rgba(15, 23, 42, 0.18)',
        popover: '0 0 0 1px rgba(15, 23, 42, 0.06), 0 10px 24px -6px rgba(15, 23, 42, 0.16), 0 24px 56px -12px rgba(15, 23, 42, 0.22)',
        'inset-soft': 'inset 0 1px 2px rgba(15, 23, 42, 0.06)',
        'btn-primary': '0 1px 2px rgba(15, 23, 42, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.12), 0 4px 12px -4px rgba(29, 78, 216, 0.45)',
        'btn-dark': '0 1px 2px rgba(15, 23, 42, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.1), 0 4px 12px -4px rgba(15, 23, 42, 0.45)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.35s ease-out both',
      },
      // ── Public website design tokens ─────────────────────────────
      // Palette derived from the AccessIQ logo: white, electric blue and deep navy.
      fontSize: {
        'display-xl': ['clamp(2.75rem, 1.1rem + 6.4vw, 7.25rem)', { lineHeight: '0.94', letterSpacing: '-0.045em' }],
        'display-l': ['clamp(2.25rem, 1.3rem + 3.8vw, 4.75rem)', { lineHeight: '1', letterSpacing: '-0.04em' }],
        'display-m': ['clamp(1.75rem, 1.2rem + 2.2vw, 3rem)', { lineHeight: '1.06', letterSpacing: '-0.03em' }],
        'display-s': ['clamp(1.25rem, 1.05rem + 0.8vw, 1.625rem)', { lineHeight: '1.2', letterSpacing: '-0.02em' }],
        lead: ['clamp(1.0625rem, 0.97rem + 0.45vw, 1.3125rem)', { lineHeight: '1.55', letterSpacing: '-0.005em' }],
        meta: ['0.75rem', { lineHeight: '1.4', letterSpacing: '0.08em' }],
      },
      spacing: {
        gutter: 'clamp(1.25rem, 4vw, 3.5rem)',
        section: 'clamp(4.5rem, 9vw, 9rem)',
      },
      maxWidth: {
        site: '90rem',
        measure: '38rem',
      },
      transitionTimingFunction: {
        editorial: 'cubic-bezier(0.2, 0.7, 0.1, 1)',
      },
      colors: {
        // Public site + workspace tokens resolve to CSS variables (see index.css): white/blue by default,
        // re-scoped to deep navy inside `.theme-navy`.
        paper: { DEFAULT: 'rgb(var(--paper) / <alpha-value>)', 2: 'rgb(var(--paper-2) / <alpha-value>)' },
        ink: { DEFAULT: 'rgb(var(--ink) / <alpha-value>)', 2: 'rgb(var(--ink-2) / <alpha-value>)', 3: 'rgb(var(--ink-3) / <alpha-value>)' },
        veil: 'rgb(var(--veil) / <alpha-value>)',
        signal: { DEFAULT: 'rgb(var(--signal) / <alpha-value>)', deep: 'rgb(var(--signal-deep) / <alpha-value>)', solid: 'rgb(var(--signal-solid) / <alpha-value>)' },
        aqua: 'rgb(var(--aqua) / <alpha-value>)',
        violet: 'rgb(var(--violet) / <alpha-value>)',
        verdict: { fail: 'rgb(var(--fail) / <alpha-value>)', pass: 'rgb(var(--pass) / <alpha-value>)' },
        sev: { critical: 'rgb(var(--sev-critical) / <alpha-value>)', serious: 'rgb(var(--sev-serious) / <alpha-value>)', moderate: 'rgb(var(--sev-moderate) / <alpha-value>)', minor: 'rgb(var(--sev-minor) / <alpha-value>)' },
        // Government / AccessIQ brand colors
        primary: {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#2563eb',
          600: '#1d4ed8',
          700: '#1e40af',
          800: '#1e3a8a',
          900: '#172554',
        },
        severity: {
          critical: '#dc2626',
          serious: '#ea580c',
          moderate: '#ca8a04',
          minor: '#2563eb',
        },
      },
    },
  },
  plugins: [],
};
