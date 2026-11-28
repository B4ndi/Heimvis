import { Platform } from 'react-native';

/**
 * Brand: the owl house. Night blue (the icon's background), lamp gold (the
 * roof line) and a warm paper background. Shared with the website (site/style.css).
 * Gold is an accent only: never body text on a light background; use `onGold` on it.
 */
export const Brand = {
  night: '#1E2A3F',
  nightDeep: '#141C2B',
  gold: '#F2B33D',
  onGold: '#3A2A00',
  paper: '#F7F1E6',
  ink: '#1A2233',
  eye: '#FFFFFF',
} as const;

export const Colors = {
  light: {
    text: Brand.ink,
    textSecondary: '#5B6170',
    background: Brand.paper,
    card: '#FFFFFF',
    border: '#E8E0D2',
    field: '#F1EBE0',
    primary: Brand.night,
    primaryText: '#FFFFFF',
    accent: '#FBEFD3',
    danger: '#B42318',
    dangerBg: '#FDECEA',
  },
  dark: {
    text: '#EDEFF4',
    textSecondary: '#9BA3B4',
    background: '#0F1522',
    card: '#182133',
    border: '#243049',
    field: '#1F2A3E',
    primary: Brand.gold,
    primaryText: Brand.onGold,
    accent: '#2E2A1E',
    danger: '#F2B8B5',
    dangerBg: '#3A1D1B',
  },
} as const;

export type Palette = { [K in keyof typeof Colors.light]: string };

/**
 * Each part of the app has its own colour so the tabs feel distinct ("lights in
 * the windows" of the owl house; home uses the brand night and gold).
 * `fg` is for icons, accents and filled buttons (white text on top passes
 * WCAG AA); `bg` is a soft tint for headers and highlights.
 */
export type Feature = 'home' | 'board' | 'polls' | 'shopping' | 'calendar' | 'chores' | 'zoot' | 'brand';

export const FeatureColors: Record<'light' | 'dark', Record<Feature, { fg: string; bg: string; onFg: string }>> = {
  light: {
    home: { fg: Brand.night, bg: '#E9EBF1', onFg: '#FFFFFF' },
    board: { fg: '#2F6FD6', bg: '#E8F0FD', onFg: '#FFFFFF' },
    polls: { fg: '#7650D6', bg: '#F0EBFC', onFg: '#FFFFFF' },
    shopping: { fg: '#C2570C', bg: '#FDF0E6', onFg: '#FFFFFF' },
    calendar: { fg: '#C23A6B', bg: '#FCEAF1', onFg: '#FFFFFF' },
    chores: { fg: '#0E7C86', bg: '#E3F4F5', onFg: '#FFFFFF' },
    zoot: { fg: '#A9C4FF', bg: '#2C3552', onFg: '#111A33' },
    brand: { fg: Brand.gold, bg: Brand.night, onFg: Brand.onGold },
  },
  dark: {
    home: { fg: Brand.gold, bg: '#262E3F', onFg: Brand.onGold },
    board: { fg: '#8DB4F5', bg: '#1B2433', onFg: '#0B1627' },
    polls: { fg: '#B9A2F5', bg: '#241E33', onFg: '#170F2B' },
    shopping: { fg: '#F5A86B', bg: '#2E2218', onFg: '#2A1505' },
    calendar: { fg: '#F29BBB', bg: '#2E1B23', onFg: '#2A0B17' },
    chores: { fg: '#6CCFD8', bg: '#16292B', onFg: '#05201F' },
    zoot: { fg: '#A9C4FF', bg: '#2C3552', onFg: '#111A33' },
    brand: { fg: Brand.gold, bg: Brand.night, onFg: Brand.onGold },
  },
};

/** Easter egg: chores called "Zoot" or "Påfyll" get a dusky, cloudy card (same in light and dark mode). */
export const Zoot = {
  card: '#232B45',
  text: '#EEF1FB',
  muted: '#B7BFDB',
  accent: '#A9C4FF',
  cloud: '#56628A',
  overdue: '#FFB4A9',
} as const;

export const Spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 32 } as const;
export const Radius = { sm: 12, md: 18, lg: 24, pill: 999 } as const;
/** Display face for titles (Bricolage Grotesque, OFL), loaded in the root layout. Body text stays on the system font. */
export const Display = 'BricolageGrotesque_700Bold';
export const DisplayHeavy = 'BricolageGrotesque_800ExtraBold';
export const Mono = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' });

export const Shadow = Platform.select({
  ios: { shadowColor: '#1A2233', shadowOpacity: 0.07, shadowRadius: 14, shadowOffset: { width: 0, height: 4 } },
  android: { elevation: 1 },
  default: { boxShadow: '0 4px 14px rgba(26, 34, 51, 0.07)' },
}) as object;
