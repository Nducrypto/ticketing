import AsyncStorage from "@react-native-async-storage/async-storage";
import { SplashScreen } from "expo-router";
import { useEffect, useState } from "react";

SplashScreen.preventAutoHideAsync();
const ONBOARDING_KEY = "onboardingCompleted";

export const useAppBootsrap = () => {
  const [appReady, setAppReady] = useState(false);
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState<
    null | boolean
  >(null);

  useEffect(() => {
    async function bootStrap() {
      try {
        await Promise.all([loadOnboarding()]);
      } catch (error) {
      } finally {
        setAppReady(true);
        await SplashScreen.hide();
      }
    }
    bootStrap();
  }, []);

  const loadOnboarding = async () => {
    try {
      const status = await AsyncStorage.getItem(ONBOARDING_KEY);
      if (status !== null) {
        setHasCompletedOnboarding(true);
      } else {
        setHasCompletedOnboarding(false);
      }
    } catch (error) {}
  };
  return { hasCompletedOnboarding, appReady };
};
