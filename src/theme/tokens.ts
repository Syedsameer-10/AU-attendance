import { Platform } from 'react-native';

export const COLORS = {
  bg: '#090604',
  surface: '#130D08',
  surfaceElevated: '#1D130B',
  border: '#4D2B10',
  borderLight: '#7A451B',
  borderBright: '#FF8C1A',
  textPrimary: '#FFE7C7',
  textSecondary: '#C88D55',
  textMuted: '#7E5430',
  accent: '#FF8C1A',
  accentDark: '#9A4B0A',
  safe: '#4ADE80',
  safeBg: '#0C2918',
  danger: '#FF5252',
  dangerBg: '#360B0B',
  warning: '#FBBF24',
  warningBg: '#332005',
} as const;

export const MONO_FONT = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
  default: 'monospace',
});
