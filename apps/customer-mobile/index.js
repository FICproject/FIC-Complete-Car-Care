import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';
import { displayCCCPNotification } from './src/services/pushNotificationService';

try {
  // eslint-disable-next-line global-require
  const messagingModule = require('@react-native-firebase/messaging');
  const messaging = messagingModule?.default || messagingModule;
  if (typeof messaging === 'function') {
    messaging().setBackgroundMessageHandler(async (remoteMessage) => {
      if (!remoteMessage?.notification && (remoteMessage?.data?.title || remoteMessage?.data?.body)) {
        await displayCCCPNotification(remoteMessage);
      }
    });
  }
} catch (e) {
  // Firebase not configured yet (missing google-services.json)
}

AppRegistry.registerComponent(appName, () => App);
