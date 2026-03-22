import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import { Alert, Platform } from "react-native";

export const useNotification = async () => {
  const router = useRouter();

  useEffect(() => {
    registerForPushNotificationsAsync().then((token) => {
      if (token) {
        // TODO: Send this token to your server
      }
    });

    // Listener for notifications received while the app is foregrounded
    const notificationListener = Notifications.addNotificationReceivedListener(
      (notification) => {},
    );

    // Listener for when a user taps on a notification (either while the app is open or closed)
    const responseListener =
      Notifications.addNotificationResponseReceivedListener((response) => {
        // TODO: Handle the notification data, e.g., navigate to a specific screen
        const data = response.notification.request.content.data;
        router.push(`/cate`);
        //  router.push(`/categories/${data.projectId}`)
      });

    // Clean up listeners on unmount
    return () => {
      notificationListener.remove();
      responseListener.remove();
    };
  }, []);

  async function registerForPushNotificationsAsync() {
    let token;

    // 1. Set up a default notification channel for Android (required for Android 8+)
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", {
        name: "default",
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#FF231F7C",
      });
    }

    // 2. Check if we're on a real device
    if (Device.isDevice) {
      // 3. Check and request permissions
      const { status: existingStatus } =
        await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      if (existingStatus !== "granted") {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      if (finalStatus !== "granted") {
        Alert.alert(
          "Permission not granted",
          "Failed to get push token for push notification!",
        );
        return;
      }

      // 4. Get the project ID to attribute the token correctly
      const projectId =
        Constants?.expoConfig?.extra?.eas?.projectId ??
        Constants?.easConfig?.projectId;
      if (!projectId) {
        Alert.alert("Error", "Project ID not found");
        return;
      }

      // 5. Get the Expo push token
      try {
        token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
      } catch (e) {
        Alert.alert("Error", `Could not get push token: ${e}`);
      }
    } else {
      Alert.alert("Error", "Must use physical device for push notifications");
    }

    return token;
  }
};

async function sendPushNotification() {
  const message = {
    to: "expoPushToken",
    sound: "default",
    title: "Hello from Universal!",
    body: "You have a new message from Ndubuisi.",
    data: {
      screen: "categories",
      senderId: "12345666",
      type: "message",
      timestamp: Date.now(),
    }, // Optional data payload
    ttl: 604800, // How long to keep trying (in seconds)
    priority: "high", // Higher priority for important messages
  };

  await fetch("https://exp.host/--/api/v2/push/send", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(message),
  });
}
