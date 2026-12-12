import { Platform } from 'react-native';

export const COLORS = {
  // Hardware chassis & CRT glass
  chassis: '#160E08',
  bg: '#060403',
  surface: '#100A05',
  surfaceElevated: '#1A1008',
  tvaOrange: '#E35118',
  tvaOrangeDark: '#8F2D09',
  crtTealRim: '#2C6A82',

  // Borders & grids
  border: '#44260E',
  borderLight: '#734117',
  borderBright: '#FFA024',
  gridLine: 'rgba(255, 160, 36, 0.09)',

  // Phosphor typography
  textPrimary: '#FFE6BE',
  textSecondary: '#CF873B',
  textMuted: '#7B4A21',

  // Semantic phosphor accents
  accent: '#FFA024',
  accentDark: '#8F4709',
  safe: '#3CE06E',
  safeBg: '#072211',
  danger: '#FF4329',
  dangerBg: '#2E0905',
  warning: '#FFC13B',
  warningBg: '#2B1B04',
} as const;

export const MONO_FONT = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
  default: 'monospace',
});
