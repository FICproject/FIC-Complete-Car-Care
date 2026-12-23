import { PermissionsAndroid, Platform } from 'react-native';

export type OsPermissionState = 'granted' | 'denied' | 'unavailable';

export async function getNotificationPermissionState(): Promise<OsPermissionState> {
  if (Platform.OS !== 'android') return 'granted';
  if (Number(Platform.Version) < 33) return 'granted';
  try {
    const perm = PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS;
    if (!perm) return 'unavailable';
    const granted = await PermissionsAndroid.check(perm);
    return granted ? 'granted' : 'denied';
  } catch {
    return 'unavailable';
  }
}

export async function requestNotificationPermission(
  title: string,
  message: string,
): Promise<OsPermissionState> {
  if (Platform.OS !== 'android') return 'granted';
  if (Number(Platform.Version) < 33) return 'granted';
  try {
    const perm = PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS;
    if (!perm) return 'unavailable';
    const already = await PermissionsAndroid.check(perm);
    if (already) return 'granted';
    const result = await PermissionsAndroid.request(perm, {
      title,
      message,
      buttonPositive: 'Allow',
      buttonNegative: 'Not Now',
    });
    return result === PermissionsAndroid.RESULTS.GRANTED ? 'granted' : 'denied';
  } catch {
    return 'unavailable';
  }
}

let lastFcmToken: string | null = null;

function getNativeMessagingModule(): any | null {
  try {
    const globalObj = globalThis as any;
    if (globalObj.__FIC_FCM_MESSAGING__) {
      return globalObj.__FIC_FCM_MESSAGING__;
    }
    return null;
  } catch {
    return null;
  }
}

export async function getCurrentFcmToken(): Promise<string | null> {
  if (lastFcmToken) return lastFcmToken;
  const messagingFn = getNativeMessagingModule();
  if (!messagingFn) return null;
  try {
    const token: string | null = (await messagingFn().getToken?.()) || null;
    if (token) lastFcmToken = token;
    return token;
  } catch {
    return null;
  }
}

export async function initPushMessagingBridge(opts: {
  onToken: (token: string) => Promise<void> | void;
  onForegroundMessage: (msg: {
    title: string;
    body: string;
    category?: string;
    priority?: string;
  }) => void;
  onNotificationOpened?: (data: Record<string, any>) => void;
}): Promise<{ available: boolean; token: string | null; unsubscribe: () => void }> {
  const messagingFn = getNativeMessagingModule();
  if (!messagingFn) {
    return { available: false, token: null, unsubscribe: () => {} };
  }
  try {
    const messaging = messagingFn();
    await messaging.requestPermission?.().catch(() => {});
    const token: string | null = (await messaging.getToken?.()) || null;
    if (token) {
      lastFcmToken = token;
      await opts.onToken(token);
    }
    const unsubToken = messaging.onTokenRefresh?.((nextToken: string) => {
      if (nextToken) {
        lastFcmToken = nextToken;
        opts.onToken(nextToken);
      }
    });
    const unsubMsg = messaging.onMessage?.((remoteMessage: any) => {
      const title = String(remoteMessage?.notification?.title || remoteMessage?.data?.title || 'FIC Alert');
      const body = String(remoteMessage?.notification?.body || remoteMessage?.data?.body || '');
      opts.onForegroundMessage({
        title,
        body,
        category: remoteMessage?.data?.category,
        priority: remoteMessage?.data?.priority,
      });
    });
    const unsubOpened = messaging.onNotificationOpenedApp?.((remoteMessage: any) => {
      if (opts.onNotificationOpened && remoteMessage?.data) {
        opts.onNotificationOpened(remoteMessage.data);
      }
    });
    if (opts.onNotificationOpened) {
      messaging
        .getInitialNotification?.()
        .then((initial: any) => {
          if (initial?.data && opts.onNotificationOpened) {
            opts.onNotificationOpened(initial.data);
          }
        })
        .catch(() => {});
    }
    return {
      available: true,
      token,
      unsubscribe: () => {
        if (typeof unsubToken === 'function') unsubToken();
        if (typeof unsubMsg === 'function') unsubMsg();
        if (typeof unsubOpened === 'function') unsubOpened();
      },
    };
  } catch {
    return { available: false, token: null, unsubscribe: () => {} };
  }
}
