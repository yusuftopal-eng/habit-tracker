import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#0f172a',
    textSecondary: '#64748b',
    background: '#f4f6fa',
    card: '#ffffff',
    border: '#e5e8ef',
    accent: '#6d5dfc',
    onAccent: '#ffffff',
    accentSoft: '#efedff',
    income: '#0f9f6e',
    expense: '#e5484d',
    warning: '#d97706',
  },
  dark: {
    text: '#eef1f6',
    textSecondary: '#97a1b3',
    background: '#0b0e14',
    card: '#151a23',
    border: '#252c38',
    accent: '#9d93ff',
    onAccent: '#0b0e14',
    accentSoft: '#231f45',
    income: '#3ecf8e',
    expense: '#ff6b6f',
    warning: '#f0a742',
  },
} as const;

export type Palette = { [K in keyof typeof Colors.light]: string };

export const Spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const Radius = { sm: 8, md: 12, lg: 18, pill: 999 } as const;
export const MaxContentWidth = 720;

export const Fonts = Platform.select({
  web: { sans: 'var(--font-display)', mono: 'var(--font-mono)' },
  default: { sans: undefined, mono: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
});
