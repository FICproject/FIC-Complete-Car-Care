import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

interface BrandGradientButtonProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  icon?: React.ReactNode;
  trailingIcon?: React.ReactNode;
  height?: number;
  small?: boolean;
  pill?: boolean;
  style?: ViewStyle;
}

export const BrandGradientButton: React.FC<BrandGradientButtonProps> = ({
  label,
  onPress,
  disabled = false,
  loading = false,
  icon,
  trailingIcon,
  height = 46,
  small = false,
  pill = false,
  style,
}) => {
  const radius = pill ? height / 2 : small ? 10 : 14;
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.86}
      style={[
        styles.wrapper,
        {
          height,
          borderRadius: radius,
          opacity: disabled ? 0.55 : 1,
          paddingHorizontal: small ? 12 : 18,
        },
        style,
      ]}
    >
      <View style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden' }]}>
        <Svg width="100%" height="100%" viewBox="0 0 200 46" preserveAspectRatio="none">
          <Defs>
            <LinearGradient id="svcBtnGrad" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#0EA5E9" />
              <Stop offset="1" stopColor="#1D4ED8" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="200" height="46" fill="url(#svcBtnGrad)" />
        </Svg>
      </View>
      {loading ? (
        <ActivityIndicator size="small" color="#FFFFFF" />
      ) : (
        <View style={styles.content}>
          {icon}
          <Text style={[styles.label, small && styles.labelSmall]}>{label}</Text>
          {trailingIcon}
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1D4ED8',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 3,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  label: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  labelSmall: {
    fontSize: 12,
    fontWeight: '700',
  },
});
