import React from 'react';
import { StyleProp, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

interface BrandGradientButtonProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  startColor?: string;
  endColor?: string;
  style?: StyleProp<ViewStyle>;
  height?: number;
  icon?: React.ReactNode;
  trailingIcon?: React.ReactNode;
  pill?: boolean;
  small?: boolean;
}

export const BrandGradientButton: React.FC<BrandGradientButtonProps> = ({
  label,
  onPress,
  disabled = false,
  startColor = '#7466F1',
  endColor = '#4338CA',
  style,
  height = 46,
  icon,
  trailingIcon,
  pill = false,
  small = false,
}) => {
  const gradId = `ficGrad_${startColor.replace('#', '')}_${endColor.replace('#', '')}_${small ? 's' : 'm'}`;
  const radius = pill ? height / 2 : small ? 10 : 12;
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.86}
      style={[
        styles.wrap,
        {
          height,
          borderRadius: radius,
          opacity: disabled ? 0.58 : 1,
          backgroundColor: endColor,
        },
        style,
      ]}
    >
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
          <Defs>
            <LinearGradient id={gradId} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor={startColor} stopOpacity="1" />
              <Stop offset="1" stopColor={endColor} stopOpacity="1" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100" height="100" fill={`url(#${gradId})`} />
        </Svg>
      </View>
      {icon}
      <Text style={[styles.label, small && styles.labelSmall]}>{label}</Text>
      {trailingIcon}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 16,
    overflow: 'hidden',
    shadowColor: '#4338CA',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  label: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  labelSmall: {
    fontSize: 12,
  },
});
