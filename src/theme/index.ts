export const colors = {
  background: '#0A0A0F',
  surface: '#12121A',
  card: '#1A1A28',
  cardElevated: '#222235',
  primary: '#C9A84C',
  primaryLight: '#E8C96A',
  primaryDark: '#A07830',
  secondary: '#F5F0E8',
  accent: '#7C6FCD',
  accentLight: '#9B8FE0',
  success: '#4CAF8A',
  warning: '#E8A84C',
  error: '#CF6679',
  text: '#FFFFFF',
  textSecondary: '#9090A8',
  textMuted: '#606080',
  border: '#2A2A40',
  borderLight: '#3A3A55',
  overlay: 'rgba(0,0,0,0.75)',
  userBubble: '#2A2A45',
  aiBubble: '#1E1E35',
};

export const gradients = {
  primary: ['#E8C96A', '#C9A84C', '#A07830'] as string[],
  background: ['#0A0A0F', '#0F0F1E'] as string[],
  card: ['#1E1E30', '#141428'] as string[],
  gold: ['#F5D78E', '#C9A84C', '#8B6914'] as string[],
  surface: ['#1A1A28', '#12121A'] as string[],
  hero: ['#0A0A0F', '#1A1428', '#0A0A0F'] as string[],
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  xxxl: 64,
};

export const borderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  full: 9999,
};

export const typography = {
  h1: { fontSize: 32, fontWeight: '700' as const, letterSpacing: -0.8 },
  h2: { fontSize: 26, fontWeight: '700' as const, letterSpacing: -0.5 },
  h3: { fontSize: 20, fontWeight: '600' as const, letterSpacing: -0.3 },
  h4: { fontSize: 17, fontWeight: '600' as const },
  body: { fontSize: 15, fontWeight: '400' as const, lineHeight: 22 },
  bodySmall: { fontSize: 13, fontWeight: '400' as const, lineHeight: 19 },
  caption: { fontSize: 11, fontWeight: '500' as const, letterSpacing: 0.3 },
  button: { fontSize: 16, fontWeight: '600' as const, letterSpacing: 0.2 },
  buttonSm: { fontSize: 14, fontWeight: '600' as const },
  label: { fontSize: 12, fontWeight: '600' as const, letterSpacing: 0.8, textTransform: 'uppercase' as const },
};

export const shadows = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  primary: {
    shadowColor: '#C9A84C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
};
