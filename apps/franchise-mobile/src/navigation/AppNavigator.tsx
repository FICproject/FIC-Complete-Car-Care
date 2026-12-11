import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text } from 'react-native';

const Tab = createBottomTabNavigator();

function PlaceholderScreen({ title }: { title: string }) {
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F8FAFC' }}>
      <Text style={{ fontSize: 18, fontWeight: '700', color: '#0B1F3A' }}>{title}</Text>
    </View>
  );
}

export default function AppNavigator() {
  return (
    <Tab.Navigator screenOptions={{ tabBarActiveTintColor: '#F97316', tabBarInactiveTintColor: '#64748B' }}>
      <Tab.Screen name="Home" children={() => <PlaceholderScreen title="Franchise Dashboard" />} />
      <Tab.Screen name="Bookings" children={() => <PlaceholderScreen title="Booking Management" />} />
      <Tab.Screen name="Staff" children={() => <PlaceholderScreen title="Staff & Technicians" />} />
      <Tab.Screen name="Finance" children={() => <PlaceholderScreen title="Revenue, Royalty & Settlements" />} />
      <Tab.Screen name="Profile" children={() => <PlaceholderScreen title="Franchise Profile & Settings" />} />
    </Tab.Navigator>
  );
}
