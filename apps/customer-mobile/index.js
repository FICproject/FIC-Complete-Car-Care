import { AppRegistry } from 'react-native';
import messaging from '@react-native-firebase/messaging';
import App from './App';
import { name as appName } from './app.json';
import { displayCCCPNotification } from './src/services/pushNotificationService';

try {
  messaging().setBackgroundMessageHandler(async (remoteMessage) => {
    // Hybrid notification+data messages are displayed natively by Android OS
    // even when killed; only render via Notifee for data-only messages.
    if (!remoteMessage?.notification && (remoteMessage?.data?.title || remoteMessage?.data?.body)) {
      await displayCCCPNotification(remoteMessage);
    }
  });
} catch (e) {
  // Firebase not configured yet (missing google-services.json)
}

AppRegistry.registerComponent(appName, () => App);
