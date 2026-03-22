import { useAppBootsrap } from "@/hooks/useAppBootstrap";
import { Redirect } from "expo-router";

export default function Index() {
  const { hasCompletedOnboarding } = useAppBootsrap();

  return <Redirect href={hasCompletedOnboarding ? "/(tabs)" : "/onboarding"} />;
}
