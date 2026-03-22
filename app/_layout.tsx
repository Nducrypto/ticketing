import { useColorScheme } from "@/hooks/use-color-scheme";
import { DefaultTheme, ThemeProvider } from "@react-navigation/native";

import { useAppBootsrap } from "@/hooks/useAppBootstrap";
import { useNotification } from "@/hooks/useNotification";
import { useUser } from "@/hooks/useUser";
import * as Notifications from "expo-notifications";
import { SplashScreen, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import "react-native-reanimated";
import { SafeAreaProvider } from "react-native-safe-area-context";
export const unstable_settings = { anchor: "(tabs)" };

SplashScreen.preventAutoHideAsync();

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
    priority: Notifications.AndroidNotificationPriority.HIGH,
  }),
});
export default function RootLayout() {
  const isDarkMode = useColorScheme() === "dark";
  useNotification();
  useAppBootsrap();
  useUser();

  return (
    <SafeAreaProvider>
      {/* <ThemeProvider value={isDarkMode? DarkTheme : DefaultTheme}> */}
      <ThemeProvider value={DefaultTheme}>
        <Stack screenOptions={{ headerShown: true }}>
          <Stack.Screen name="onboarding" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen
            name="cate"
            options={{ headerBackTitle: "Categories" }}
          />

          <Stack.Screen
            name="(auth)/register"
            options={{ headerShown: false }}
          />
          <Stack.Screen name="(auth)/login" options={{ headerShown: false }} />
          <Stack.Screen
            name="(auth)/verify-email"
            options={{ headerShown: false, headerBackVisible: false }}
          />
          <Stack.Screen
            name="scan-qr"
            options={{ headerShown: false, headerBackVisible: false }}
          />
          <Stack.Screen
            name="(event)/create-event"
            options={{ title: "Create-event", headerBackTitle: "Event" }}
          />
          <Stack.Screen
            name="(event)/[id]"
            options={{ title: "Event-Detail", headerBackTitle: "Event" }}
          />
          <Stack.Screen
            name="purchase-ticket"
            options={{
              title: "Purchase ticket",
              headerBackTitle: "Event-Detail",
            }}
          />
          <Stack.Screen
            name="event-checkin"
            options={{
              title: "Event Checkin",
              headerBackTitle: "Event-Detail",
            }}
          />
          <Stack.Screen
            name="ticket-detail"
            options={{
              title: "Ticket Detail",
              headerBackTitle: "Event-Detail",
            }}
          />
        </Stack>
        <StatusBar style="dark" />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
