import { AppRegistry } from 'react-native';
import messaging from '@react-native-firebase/messaging';
import App from './App';
import { displayFranchiseNotification } from './src/services/pushNotificationService';

try {
  messaging().setBackgroundMessageHandler(async (remoteMessage) => {
    await displayFranchiseNotification(remoteMessage);
  });
} catch (e) {
  // Firebase not configured yet
}

AppRegistry.registerComponent('CCCPCustomer', () => App);
