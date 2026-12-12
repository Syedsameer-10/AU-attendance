import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, Line, Path, Pattern, Rect } from 'react-native-svg';
import { COLORS, MONO_FONT } from '../theme/tokens';

export type ShellTabKey = 'dashboard' | 'login-sync' | 'settings';

interface TvaShellProps {
  activeTab: ShellTabKey | 'detail';
  statusText: string;
  disableScanlines?: boolean;
  onSelectTab?: (tab: ShellTabKey) => void;
  children: React.ReactNode;
}

function TvaLogoMark() {
  return (
    <Svg width={44} height={18} viewBox="0 0 44 18">
      {/* Stylized TVA block emblem */}
      <Path
        d="M1 2 H14 V6 H9.5 V16 H5.5 V6 H1 Z"
        fill={COLORS.bg}
      />
      <Path
        d="M14.5 2 H19 L22.5 11.5 L26 2 H30.5 L24.5 16 H20.5 Z"
        fill={COLORS.bg}
      />
      <Path
        d="M33 2 H38 L43 16 H38.8 L37.8 13 H33.2 L32.2 16 H28 Z M34.2 10 H36.8 L35.5 5.8 Z"
        fill={COLORS.bg}
      />
    </Svg>
  );
}

function CrtGlassOverlay() {
  return (
    <View style={styles.overlayWrap} pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern
            id="crtScanlines"
            width="10"
            height="4"
            patternUnits="userSpaceOnUse"
          >
            <Line
              x1="0"
              y1="0"
              x2="10"
              y2="0"
              stroke="rgba(0, 0, 0, 0.32)"
              strokeWidth="1.5"
            />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#crtScanlines)" />
        {/* Subtle top CRT curved glass glare */}
        <Path
          d="M 18 8 L 96 8 L 82 15 L 14 15 Z"
          fill="rgba(255, 230, 190, 0.045)"
        />
        <Path
          d="M 106 8 L 142 8 L 132 15 L 98 15 Z"
          fill="rgba(255, 230, 190, 0.035)"
        />
      </Svg>
    </View>
  );
}

const MENU_ITEMS: Array<{ key: ShellTabKey; label: string }> = [
  { key: 'dashboard', label: 'TIMELINE' },
  { key: 'login-sync', label: 'PORTAL' },
  { key: 'settings', label: 'CONFIG' },
];

export function TvaShell({
  activeTab,
  statusText,
  disableScanlines = false,
  onSelectTab,
  children,
}: TvaShellProps) {
  return (
    <View style={styles.chassis}>
      {/* Top TVA Hardware Nameplate */}
      <View style={styles.nameplate}>
        <View style={styles.nameplateLeft}>
          <TvaLogoMark />
          <View style={styles.nameplateDivider} />
          <Text style={styles.nameplateSub}>TIME VARIANCE AUTHORITY</Text>
        </View>
        <View style={styles.statusChip}>
          <View style={styles.statusLed} />
          <Text style={styles.statusChipText}>{statusText}</Text>
        </View>
      </View>

      {/* Recessed CRT Glass Frame (Outer burnt orange rim + inner cyan-teal CRT bezel) */}
      <View style={styles.crtOuterRim}>
        <View style={styles.crtInnerGlass}>
          <View style={styles.crtScreen}>
            {children}
            {!disableScanlines ? <CrtGlassOverlay /> : null}
          </View>

          {/* Bottom Classic Terminal Command Bar (FILE EDIT VIEW style) */}
          {activeTab !== 'detail' && onSelectTab ? (
            <View style={styles.commandBar}>
              <Text style={styles.commandBrand}>TVA</Text>
              <View style={styles.commandItems}>
                {MENU_ITEMS.map((item) => {
                  const active = activeTab === item.key;
                  return (
                    <Pressable
                      key={item.key}
                      style={[
                        styles.commandBtn,
                        active && styles.commandBtnActive,
                      ]}
                      onPress={() => onSelectTab(item.key)}
                    >
                      <Text
                        style={[
                          styles.commandText,
                          active && styles.commandTextActive,
                        ]}
                      >
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chassis: {
    flex: 1,
    backgroundColor: COLORS.chassis,
    paddingHorizontal: 8,
    paddingTop: 6,
    paddingBottom: 8,
    gap: 6,
  },
  nameplate: {
    backgroundColor: COLORS.tvaOrange,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#FF7B42',
  },
  nameplateLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  nameplateDivider: {
    width: 1,
    height: 14,
    backgroundColor: 'rgba(6, 4, 3, 0.35)',
  },
  nameplateSub: {
    color: COLORS.bg,
    fontFamily: MONO_FONT,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(6, 4, 3, 0.22)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 4,
  },
  statusLed: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.safe,
  },
  statusChipText: {
    color: COLORS.bg,
    fontFamily: MONO_FONT,
    fontSize: 9,
    fontWeight: '800',
  },
  crtOuterRim: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: COLORS.tvaOrangeDark,
    backgroundColor: '#0D0805',
    padding: 3,
  },
  crtInnerGlass: {
    flex: 1,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: COLORS.crtTealRim,
    backgroundColor: COLORS.bg,
    overflow: 'hidden',
  },
  crtScreen: {
    flex: 1,
    position: 'relative',
  },
  overlayWrap: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  commandBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#0A0604',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  commandBrand: {
    color: COLORS.tvaOrange,
    fontFamily: MONO_FONT,
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  commandItems: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  commandBtn: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  commandBtnActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.textPrimary,
  },
  commandText: {
    color: COLORS.textSecondary,
    fontFamily: MONO_FONT,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  commandTextActive: {
    color: COLORS.bg,
    fontWeight: '900',
  },
});
