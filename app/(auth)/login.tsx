// mobile/src/screens/RegisterScreen.js
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { account, ID } from "../../config/appWrite";

export default function RegisterScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useRouter();

  const handleLogin = async () => {
    if (!email || !password) {
      return Alert.alert("Fill in the required field");
    }
    try {
      await account.createEmailPasswordSession(email, password);
      //  await account.createEmailPasswordSession(
      //       "ndubinho9@gmail.com",
      //       "Pasword123",
      //     );
      const user = await account.get();

      if (!user?.emailVerification) {
        await account.createEmailToken(
          ID.unique(),
          "ndubinho9@gmail.com",
          true,
        );
        navigate.push({
          pathname: "/(auth)/verify-email",
          params: {
            userId: user.$id,
            email: email,
          },
        });

        return;
      }
      navigate.replace("/(tabs)/ticketing");

      // console.log("user: ", user);
    } catch (error: any) {
      console.error("Login error:", error.message);
      throw error;
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Login</Text>

      <TextInput
        style={styles.input}
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
      />

      <TextInput
        style={styles.input}
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />

      <TouchableOpacity
        style={styles.button}
        onPress={handleLogin}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Login</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigate.replace("/(auth)/register")}>
        <Text style={styles.linkText}>Don't have an account? Sign Up</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    justifyContent: "center",
    backgroundColor: "#fff",
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#6200ee",
    textAlign: "center",
    marginBottom: 30,
  },
  input: {
    backgroundColor: "#f5f5f5",
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
    fontSize: 16,
  },
  button: {
    backgroundColor: "#6200ee",
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 10,
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  linkText: {
    color: "#6200ee",
    textAlign: "center",
    marginTop: 20,
    fontSize: 14,
  },
});
