import { AppRegistry } from 'react-native';
import App from './src/App';
import { name as appName } from './app.json';

try {
  // eslint-disable-next-line global-require
  const messagingModule = require('@react-native-firebase/messaging');
  const messaging = messagingModule?.default || messagingModule;
  if (typeof messaging === 'function') {
    globalThis.__FIC_FCM_MESSAGING__ = messaging;
    messaging().setBackgroundMessageHandler(async () => {
      // Hybrid notification+data FCM payloads are displayed natively by Android OS
      // on the configured high-importance channel even when the app is closed.
    });
  }
} catch {
  // Native Firebase messaging module unavailable until native rebuild
}

AppRegistry.registerComponent(appName, () => App);
