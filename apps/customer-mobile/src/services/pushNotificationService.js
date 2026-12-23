import { Platform, PermissionsAndroid } from 'react-native';
import messaging from '@react-native-firebase/messaging';
import notifee, { AndroidImportance } from '@notifee/react-native';
import { getApiBaseUrl, getAuthToken } from './api';

const APP_ID = 'com.cccpcustomer';
const CHANNEL_ID = 'cccp_default';
const OPS_CHANNEL_ID = 'fic_operations';
const URGENT_CHANNEL_ID = 'fic_urgent_alerts';

let lastFcmToken = null;

function resolveChannelId(remoteMessage) {
  const data = remoteMessage?.data || {};
  if (data.channelId) return String(data.channelId);
  const priority = String(data.priority || '').toLowerCase();
  const category = String(data.category || '').toLowerCase();
  if (priority === 'urgent' || priority === 'high' || category === 'alert' || category === 'emergency') {
    return URGENT_CHANNEL_ID;
  }
  return OPS_CHANNEL_ID;
}

export async function ensureNotificationChannel() {
  await Promise.all([
    notifee.createChannel({
      id: URGENT_CHANNEL_ID,
      name: 'FIC Urgent Alerts',
      importance: AndroidImportance.HIGH,
      sound: 'default',
      vibration: true,
    }),
    notifee.createChannel({
      id: OPS_CHANNEL_ID,
      name: 'FIC Operations Updates',
      importance: AndroidImportance.HIGH,
      sound: 'default',
      vibration: true,
    }),
    notifee.createChannel({
      id: CHANNEL_ID,
      name: 'CCCP Updates & Alerts',
      importance: AndroidImportance.HIGH,
      sound: 'default',
      vibration: true,
    }),
  ]);
}

export async function syncPushTokenWithBackend(explicitToken) {
  try {
    const authToken = getAuthToken();
    if (!authToken) return false;
    const token = explicitToken || lastFcmToken || (await messaging().getToken().catch(() => null));
    if (!token) return false;
    lastFcmToken = token;
    const res = await fetch(`${getApiBaseUrl()}/notifications/device-token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        token,
        platform: Platform.OS === 'ios' ? 'ios' : 'android',
        appId: APP_ID,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function unregisterDeviceToken() {
  try {
    const authToken = getAuthToken();
    const token = lastFcmToken || (await messaging().getToken().catch(() => null));
    if (!authToken || !token) return false;
    await fetch(`${getApiBaseUrl()}/notifications/device-token`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ token }),
    });
    return true;
  } catch {
    return false;
  }
}

export async function displayCCCPNotification(remoteMessage) {
  await ensureNotificationChannel();
  const title =
    remoteMessage?.notification?.title ||
    remoteMessage?.data?.title ||
    'CCCP Car Care';
  const body =
    remoteMessage?.notification?.body ||
    remoteMessage?.data?.body ||
    'You have a new service update.';

  await notifee.displayNotification({
    title,
    body,
    data: remoteMessage?.data || {},
    android: {
      channelId: resolveChannelId(remoteMessage),
      smallIcon: 'ic_launcher',
      largeIcon: 'cccp_logo',
      color: '#F97316',
      pressAction: { id: 'default' },
    },
  });
}

export async function requestPushPermission() {
  if (Platform.OS === 'android' && Platform.Version >= 33) {
    await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
    );
  }
  const authStatus = await messaging().requestPermission();
  return (
    authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
    authStatus === messaging.AuthorizationStatus.PROVISIONAL
  );
}

export async function initPushNotifications(onNotificationTap) {
  try {
    const granted = await requestPushPermission();
    if (!granted) return () => {};

    await ensureNotificationChannel();
    const token = await messaging().getToken();
    if (token) {
      lastFcmToken = token;
      await syncPushTokenWithBackend(token);
    }

    const unsubscribeTokenRefresh = messaging().onTokenRefresh(async (nextToken) => {
      if (nextToken) {
        lastFcmToken = nextToken;
        await syncPushTokenWithBackend(nextToken);
      }
    });

    const unsubscribeOnMessage = messaging().onMessage(async (remoteMessage) => {
      await displayCCCPNotification(remoteMessage);
    });

    const unsubscribeOpened = messaging().onNotificationOpenedApp((remoteMessage) => {
      if (onNotificationTap && remoteMessage?.data) {
        onNotificationTap(remoteMessage.data);
      }
    });

    const initialNotification = await messaging().getInitialNotification();
    if (initialNotification && onNotificationTap && initialNotification.data) {
      onNotificationTap(initialNotification.data);
    }

    return () => {
      unsubscribeTokenRefresh();
      unsubscribeOnMessage();
      unsubscribeOpened();
    };
  } catch (err) {
    console.warn('FCM init skipped (ensure google-services.json is configured):', err?.message);
    return () => {};
  }
}
