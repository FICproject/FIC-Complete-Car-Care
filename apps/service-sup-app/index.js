import { AppRegistry } from 'react-native';
import messaging from '@react-native-firebase/messaging';
import App from './src/App';
import { name as appName } from './app.json';

globalThis.__FIC_FCM_MESSAGING__ = messaging;

messaging().setBackgroundMessageHandler(async () => {
  // System automatically displays FCM notification payloads on fic_operations / fic_urgent_alerts channels.
});

AppRegistry.registerComponent(appName, () => App);
