import { AppRegistry } from 'react-native';
import messaging from '@react-native-firebase/messaging';
import App from './App';
import { name as appName } from './app.json';
import { displayCCCPNotification } from './src/services/pushNotificationService';

try {
  messaging().setBackgroundMessageHandler(async (remoteMessage) => {
    await displayCCCPNotification(remoteMessage);
  });
} catch (e) {
  // Firebase not configured yet (missing google-services.json)
}

AppRegistry.registerComponent(appName, () => App);
