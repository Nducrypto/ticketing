// app/verify-email.jsx (or .tsx)
import { account } from "@/config/appWrite";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

const VerifyEmail = () => {
  const router = useRouter();
  const params: any = useLocalSearchParams();

  // Get params from URL/route
  const { userId, email }: any = params;

  const [otpCode, setOtpCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [timer, setTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);

  // Countdown timer for resend
  useEffect(() => {
    let interval: any;
    if (timer > 0 && !canResend) {
      interval = setInterval(() => {
        setTimer((prevTimer) => {
          if (prevTimer <= 1) {
            setCanResend(true);
            return 0;
          }
          return prevTimer - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timer, canResend]);

  const handleVerifyEmail = async () => {
    if (!otpCode || otpCode.length < 6) {
      Alert.alert("Error", "Please enter a valid 6-digit code");
      return;
    }

    setLoading(true);
    try {
      // Create session with OTP - this verifies the email
      const previousSession = await account.deleteSession("current");
      console.log("newSession: ", previousSession);
      // await account.updateEmailVerification({
      //   userId: userId || params.userId,
      //   secret: otpCode,
      // });

      const session = await account.createSession(
        userId || params.userId,
        otpCode,
      );

      // console.log("Session created:", session);

      const user = await account.get();
      if (!!user) {
        router.replace("/(tabs)/ticketing");
      }
    } catch (error: any) {
      console.error("Verification error:", error);
      Alert.alert(
        "Verification Failed",
        error.message || "Invalid or expired code. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (!canResend) return;

    setResendLoading(true);
    try {
      // Send new OTP to email
      const token = await account.createEmailToken(
        userId || params.userId,
        email || params.email,
      );

      // Reset timer
      setTimer(60);
      setCanResend(false);

      Alert.alert("Success", "New verification code sent to your email");
    } catch (error) {
      console.error("Resend error:", error);
      Alert.alert("Error", "Failed to resend code. Please try again.");
    } finally {
      setResendLoading(false);
    }
  };

  const handleGoBack = () => {
    router.back();
  };

  // Auto-format OTP input (6 digits)
  const handleOtpChange = (text: any) => {
    // Remove non-numeric characters
    const numericText = text.replace(/[^0-9]/g, "");
    // Limit to 6 digits
    setOtpCode(numericText.slice(0, 6));
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps="handled"
      >
        <TouchableOpacity style={styles.backButton} onPress={handleGoBack}>
          <Ionicons name="arrow-back" size={24} color="#6200ee" />
        </TouchableOpacity>

        <View style={styles.content}>
          {/* Icon */}
          <View style={styles.iconContainer}>
            <Ionicons name="mail-outline" size={80} color="#6200ee" />
          </View>

          {/* Title */}
          <Text style={styles.title}>Verify Your Email</Text>

          {/* Description */}
          <Text style={styles.description}>
            We've sent a 6-digit verification code to
          </Text>
          <Text style={styles.email}>{email || params.email}</Text>

          {/* OTP Input */}
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.otpInput}
              placeholder="Enter 6-digit code"
              value={otpCode}
              onChangeText={handleOtpChange}
              keyboardType="number-pad"
              maxLength={6}
              editable={!loading}
            />
          </View>

          {/* Verify Button */}
          <TouchableOpacity
            style={[styles.verifyButton, loading && styles.disabledButton]}
            onPress={handleVerifyEmail}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.verifyButtonText}>Verify Email</Text>
            )}
          </TouchableOpacity>

          {/* Resend Section */}
          <View style={styles.resendContainer}>
            <Text style={styles.resendText}>Didn't receive the code? </Text>
            {canResend ? (
              <TouchableOpacity
                onPress={handleResendCode}
                disabled={resendLoading}
              >
                {resendLoading ? (
                  <ActivityIndicator size="small" color="#6200ee" />
                ) : (
                  <Text style={styles.resendLink}>Resend</Text>
                )}
              </TouchableOpacity>
            ) : (
              <Text style={styles.timerText}>Resend in {timer} seconds</Text>
            )}
          </View>

          {/* Help Text */}
          <Text style={styles.helpText}>
            Enter the 6-digit code sent to your email address
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default VerifyEmail;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: "center",
  },
  backButton: {
    position: "absolute",
    top: 40,
    left: 20,
    zIndex: 10,
    padding: 8,
  },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "#f0e6ff",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 30,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 10,
    textAlign: "center",
  },
  description: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    marginBottom: 5,
  },
  email: {
    fontSize: 16,
    fontWeight: "600",
    color: "#6200ee",
    textAlign: "center",
    marginBottom: 30,
  },
  inputContainer: {
    width: "100%",
    marginBottom: 20,
  },
  otpInput: {
    width: "100%",
    height: 60,
    borderWidth: 2,
    borderColor: "#e0e0e0",
    borderRadius: 12,
    paddingHorizontal: 20,
    fontSize: 20,
    textAlign: "center",
    letterSpacing: 8,
    fontWeight: "600",
    backgroundColor: "#f8f8f8",
  },
  verifyButton: {
    width: "100%",
    height: 56,
    backgroundColor: "#6200ee",
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
    shadowColor: "#6200ee",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  verifyButtonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
  disabledButton: {
    backgroundColor: "#b39ddb",
    shadowOpacity: 0.1,
  },
  resendContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  resendText: {
    color: "#666",
    fontSize: 14,
  },
  resendLink: {
    color: "#6200ee",
    fontSize: 14,
    fontWeight: "600",
  },
  timerText: {
    color: "#999",
    fontSize: 14,
  },
  helpText: {
    color: "#999",
    fontSize: 12,
    textAlign: "center",
    marginTop: 10,
  },
});
