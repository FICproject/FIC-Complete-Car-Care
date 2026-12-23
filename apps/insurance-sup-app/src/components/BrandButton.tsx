import React, { useState } from 'react';
import { LayoutChangeEvent, StyleProp, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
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
  const [size, setSize] = useState({ width: 0, height });
  const gradId = `ficGrad_${startColor.replace('#', '')}_${endColor.replace('#', '')}_${small ? 's' : 'm'}`;
  const radius = pill ? height / 2 : small ? 10 : 12;

  const handleLayout = (e: LayoutChangeEvent) => {
    const { width, height: h } = e.nativeEvent.layout;
    if (width !== size.width || h !== size.height) {
      setSize({ width, height: h });
    }
  };

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.86}
      onLayout={handleLayout}
      style={[
        styles.wrap,
        {
          height,
          borderRadius: radius,
          backgroundColor: endColor,
          opacity: disabled ? 0.58 : 1,
        },
        style,
      ]}
    >
      {size.width > 0 && (
        <View
          pointerEvents="none"
          style={[
            styles.bgLayer,
            {
              width: size.width,
              height: size.height,
              borderRadius: radius,
            },
          ]}
        >
          <Svg width={size.width} height={size.height}>
            <Defs>
              <LinearGradient id={gradId} x1="0" y1="0" x2={size.width} y2="0" gradientUnits="userSpaceOnUse">
                <Stop offset="0" stopColor={startColor} stopOpacity="1" />
                <Stop offset="1" stopColor={endColor} stopOpacity="1" />
              </LinearGradient>
            </Defs>
            <Rect x={0} y={0} width={size.width} height={size.height} fill={`url(#${gradId})`} />
          </Svg>
        </View>
      )}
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
    position: 'relative',
    shadowColor: '#4338CA',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  bgLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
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
