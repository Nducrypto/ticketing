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
import { account, databases, ID } from "../../config/appWrite";
export default function RegisterScreen() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useRouter();

  const databaseId = process.env.EXPO_PUBLIC_APPWRITE_DATABASE_ID as string;
  const handleRegister = async () => {
    setLoading(true);
    try {
      const userId = ID.unique();
      const user = await account.create(userId, email, password, name);

      await databases.createDocument(databaseId, "users", ID.unique(), {
        userId: user.$id,
        email,
        name,
        phone: "+2348063749088",
        department: "user",
      });
      await account.createEmailPasswordSession(email, password);

      const token = await account.createEmailToken(ID.unique(), email, true);
      if (!!token) {
        navigate.push({
          pathname: "/(auth)/verify-email",
          params: {
            userId: user.$id,
            email: email,
          },
        });
      }
      console.log("Email sent", token);
    } catch (error: any) {
      console.error("Registration error:", error);
      Alert.alert("Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await account.deleteSession("current");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const getCurrentUser = async () => {
    try {
      const user = await account.get();
      const session = await account.listSessions();
      console.log("session: ", user);
      //   console.log("Current user:", user);
      return user;
    } catch (error: any) {
      console.log("No user logged in:", error.message);
      return null;
    }
  };
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Register</Text>

      <TextInput
        style={styles.input}
        placeholder="Full Name"
        value={name}
        onChangeText={setName}
      />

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
        onPress={handleRegister}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Register</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity onPress={handleLogout}>
        <Text style={styles.linkText}>Logout</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={getCurrentUser}>
        <Text style={styles.linkText}>Get CurrentUser</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => navigate.replace("/(auth)/login")}>
        <Text style={styles.linkText}>Already have an account? Login</Text>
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
