import React from 'react';
import { RefreshControl } from 'react-native';

export default function AppRefreshControl({ refreshing, onRefresh, ...props }) {
  return (
    <RefreshControl
      refreshing={Boolean(refreshing)}
      onRefresh={onRefresh}
      colors={['#FF6B00']}
      tintColor="#FF6B00"
      progressBackgroundColor="#FFFFFF"
      {...props}
    />
  );
}
