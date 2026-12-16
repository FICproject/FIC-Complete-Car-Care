import { Platform, PermissionsAndroid } from 'react-native';
import messaging from '@react-native-firebase/messaging';
import notifee, { AndroidImportance } from '@notifee/react-native';

const CHANNEL_ID = 'cccp_default';

export async function ensureNotificationChannel() {
  await notifee.createChannel({
    id: CHANNEL_ID,
    name: 'CCCP Updates & Alerts',
    importance: AndroidImportance.HIGH,
    sound: 'default',
  });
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
      channelId: CHANNEL_ID,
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
    console.log('CCCP Customer FCM Token:', token);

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
      unsubscribeOnMessage();
      unsubscribeOpened();
    };
  } catch (err) {
    console.warn('FCM init skipped (ensure google-services.json is configured):', err?.message);
    return () => {};
  }
}
