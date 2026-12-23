import { NativeModules, PermissionsAndroid, Platform } from 'react-native';

const { CccpNotification } = NativeModules;

export async function requestLocationPermission() {
  if (Platform.OS !== 'android') return true;
  try {
    const result = await PermissionsAndroid.requestMultiple([
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
    ]);
    const fineGranted =
      result[PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION] ===
      PermissionsAndroid.RESULTS.GRANTED;
    const coarseGranted =
      result[PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION] ===
      PermissionsAndroid.RESULTS.GRANTED;
    return fineGranted || coarseGranted;
  } catch {
    return false;
  }
}

export function openDeviceLocationSettings() {
  if (Platform.OS === 'android' && typeof CccpNotification?.openLocationSettings === 'function') {
    CccpNotification.openLocationSettings();
  }
}

async function getCoordinatesWithFallback() {
  if (Platform.OS === 'android' && typeof CccpNotification?.getCurrentLocation === 'function') {
    return CccpNotification.getCurrentLocation();
  }

  if (typeof navigator !== 'undefined' && navigator?.geolocation?.getCurrentPosition) {
    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        (pos) =>
          resolve({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
          }),
        (err) => {
          const e = new Error(err?.message || 'Unable to detect GPS coordinates.');
          e.code = err?.code === 2 ? 'GPS_DISABLED' : 'LOCATION_ERROR';
          reject(e);
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }
      );
    });
  }

  const err = new Error('Location services are unavailable on this device.');
  err.code = 'GPS_UNAVAILABLE';
  throw err;
}

export async function reverseGeocodeCoords(latitude, longitude) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
        latitude
      )}&lon=${encodeURIComponent(longitude)}&addressdetails=1`,
      {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'CCCPCustomerApp/1.0',
        },
        signal: controller.signal,
      }
    );
    if (!res.ok) {
      throw new Error('Could not resolve address from coordinates.');
    }
    const data = await res.json();
    const addr = data?.address || {};
    const houseNo = addr.house_number || '';
    const street =
      addr.road ||
      addr.pedestrian ||
      addr.residential ||
      addr.street ||
      '';
    const area =
      addr.suburb ||
      addr.neighbourhood ||
      addr.quarter ||
      addr.city_district ||
      addr.county ||
      '';
    const city =
      addr.city ||
      addr.town ||
      addr.village ||
      addr.municipality ||
      addr.state_district ||
      '';
    const district = addr.state_district || addr.county || city;
    const state = addr.state || '';
    const pinCode = String(addr.postcode || '').replace(/\D/g, '').slice(0, 6);
    const landmark = addr.amenity || addr.building || addr.shop || addr.tourism || '';

    return {
      latitude,
      longitude,
      houseNo,
      street,
      area,
      city,
      district,
      state,
      pinCode,
      landmark,
      displayName: data?.display_name || '',
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function detectCurrentAddress() {
  const granted = await requestLocationPermission();
  if (!granted) {
    const err = new Error('Please allow location permission or enter your address manually.');
    err.code = 'PERMISSION_DENIED';
    throw err;
  }
  const coords = await getCoordinatesWithFallback();
  if (!coords || typeof coords.latitude !== 'number' || typeof coords.longitude !== 'number') {
    const err = new Error('Could not read device coordinates. Please try again.');
    err.code = 'LOCATION_ERROR';
    throw err;
  }
  return reverseGeocodeCoords(coords.latitude, coords.longitude);
}
