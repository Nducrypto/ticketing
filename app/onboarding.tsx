import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import AppIntroSlider from "react-native-app-intro-slider";

export default function OnboardingScreen() {
  const slides = [
    {
      key: "welcome",
      title: "Welcome to StyleHub",
      text: "Discover your unique style and express yourself",
      image: require("@/assets/images/react-logo.png"),
      backgroundColor: "#f5f5f5",
    },
    {
      key: "step1",
      title: "Discover Trends",
      text: "Stay up to date with the latest fashion trends",
      image: require("@/assets/images/icon.png"),
      backgroundColor: "#e8f4fd",
    },
    {
      key: "step2",
      title: "Personalized Experience",
      text: "Get recommendations tailored just for you",
      image: require("@/assets/images/icon.png"),
      backgroundColor: "#f0f0f0",
    },
  ];

  const renderItem = ({ item }: any) => (
    <View style={[styles.slide, { backgroundColor: item.backgroundColor }]}>
      <Image source={item.image} style={styles.image} />
      <Text style={styles.title}>{item.title}</Text>
      <Text style={styles.text}>{item.text}</Text>
    </View>
  );

  const onDone = async () => {
    await AsyncStorage.setItem("hasCompletedOnboarding", "true");
    router.replace("/(tabs)");
  };

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.skipContainer}>
        <TouchableOpacity
          style={styles.skipButton}
          onPress={() => router.replace("/(tabs)")}
        >
          <Text style={styles.skipButtonText}>Skip</Text>
        </TouchableOpacity>
      </View>
      <AppIntroSlider
        renderItem={renderItem}
        data={slides}
        onDone={onDone}
        scrollEnabled={false}
        showSkipButton={false}
        onSkip={() => {}}
        showPrevButton={true}
        bottomButton={true}
        renderPrevButton={() => <Text style={styles.buttonText}>prev </Text>}
        renderNextButton={() => <Text style={styles.buttonText}>Next →</Text>}
        renderDoneButton={() => (
          <Text style={styles.buttonText}>Get Started</Text>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  slide: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingBottom: 100,
  },
  image: {
    width: 200,
    height: 200,
    marginBottom: 30,
    resizeMode: "contain",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#333",
    textAlign: "center",
    marginBottom: 10,
    paddingHorizontal: 20,
  },
  text: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
    paddingHorizontal: 30,
    lineHeight: 22,
  },

  buttonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "white",
    textAlign: "center",

    backgroundColor: "#007AFF",
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25,
    marginHorizontal: 20,
  },

  // skipButtonText: {
  //   fontSize: 16,
  //   color: "#007AFF",
  //   fontWeight: "600",
  //   position: "absolute",
  //   top: -600,
  //   right: 20,
  //   padding: 10,
  // },

  skipContainer: {
    position: "absolute",
    top: 50, // Adjust for status bar
    right: 20,
    zIndex: 1000, // Make sure it's above the slider
  },
  skipButton: {
    padding: 10,
  },
  skipButtonText: {
    fontSize: 16,
    color: "#007AFF",
    fontWeight: "600",
  },
});
