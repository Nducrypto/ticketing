// app/(tabs)/my-qr.jsx
import { useUser } from "@/hooks/useUser";
import { Ionicons } from "@expo/vector-icons";
import * as FileSystem from "expo-file-system";
// mport { documentDirectory, writeAsStringAsync, EncodingType } from 'expo-file-system';
import * as Sharing from "expo-sharing";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import QRCode from "react-native-qrcode-svg";

export default function MyQRScreen() {
  const [qrValue, setQrValue] = useState("");
  let qrRef: any = null;

  const { currentUser } = useUser();
  const qrData = {
    userId: currentUser?.$id,
    email: currentUser?.email,
    name: currentUser?.name,
    verified: currentUser?.emailVerification,
    timestamp: new Date()?.toISOString(),
    type: "user_verification",
  };
  useEffect(() => {
    setQrValue(JSON.stringify(qrData));
  }, []);

  const saveQRCode = async () => {
    if (!qrRef) {
      Alert.alert("Error", "QR code not ready");
      return;
    }

    try {
      qrRef.toDataURL(async (dataURL: any) => {
        const fileName = `qr_${currentUser?.$id}.png`;
        const filePath = FileSystem?.documentDirectory + fileName;
        // const filePath = FileSystem.documentDirectory + fileName;

        // await FileSystem.writeAsStringAsync(filePath, dataURL.split(',')[1], {
        //   encoding: FileSystem.EncodingType.Base64,
        // });

        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(filePath);
        } else {
          Alert.alert("Success", "QR code saved to device");
        }
      });
    } catch (error) {
      console.error("Error saving QR:", error);
      Alert.alert("Error", "Failed to save QR code");
    }
  };

  const shareQRCode = async () => {
    try {
      const result = await Share.share({
        message: `My verified QR code for Ticketing App\nUser: ${currentUser?.name}\nEmail: ${currentUser?.email}`,
        title: "My QR Code",
      });
    } catch (error: any) {
      Alert.alert("Error", error.message);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>My QR Code</Text>
        <Text style={styles.subtitle}>
          Scan this code for quick check-in at events
        </Text>
      </View>

      <View style={styles.qrCard}>
        <View style={styles.qrWrapper}>
          {qrValue ? (
            <QRCode
              value={qrValue}
              size={250}
              color="#000"
              backgroundColor="#fff"
              logo={require("@/assets/images/icon.png")}
              logoSize={50}
              logoBackgroundColor="#fff"
              ecl="H"
              getRef={(c) => (qrRef = c)}
            />
          ) : (
            <ActivityIndicator size="large" color="#6200ee" />
          )}
        </View>

        <View style={styles.userInfo}>
          <Text style={styles.userName}>{currentUser?.name}</Text>
          <Text style={styles.userEmail}>{currentUser?.email}</Text>
          <View style={styles.verifiedBadge}>
            <Ionicons name="checkmark-circle" size={16} color="#4CAF50" />
            <Text style={styles.verifiedText}>Verified</Text>
          </View>
        </View>

        <View style={styles.buttonContainer}>
          <TouchableOpacity style={styles.saveButton} onPress={saveQRCode}>
            <Ionicons name="download-outline" size={24} color="#fff" />
            <Text style={styles.buttonText}>Save</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.shareButton} onPress={shareQRCode}>
            <Ionicons name="share-outline" size={24} color="#fff" />
            <Text style={styles.buttonText}>Share</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.infoCard}>
        <Ionicons name="information-circle-outline" size={24} color="#6200ee" />
        <Text style={styles.infoText}>
          Present this QR code at event entry for quick verification. Each scan
          will be logged for attendance tracking.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  header: {
    padding: 20,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#333",
  },
  subtitle: {
    fontSize: 14,
    color: "#666",
    marginTop: 5,
  },
  qrCard: {
    backgroundColor: "#fff",
    margin: 20,
    padding: 20,
    borderRadius: 15,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  qrWrapper: {
    padding: 20,
    backgroundColor: "#f8f8f8",
    borderRadius: 12,
    marginBottom: 20,
  },
  userInfo: {
    alignItems: "center",
    marginBottom: 20,
  },
  userName: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 5,
  },
  userEmail: {
    fontSize: 14,
    color: "#666",
    marginBottom: 10,
  },
  verifiedBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E8F5E9",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  verifiedText: {
    color: "#4CAF50",
    marginLeft: 5,
    fontWeight: "600",
  },
  buttonContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    width: "100%",
    marginTop: 10,
  },
  saveButton: {
    flexDirection: "row",
    backgroundColor: "#4CAF50",
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 10,
    alignItems: "center",
    marginRight: 10,
  },
  shareButton: {
    flexDirection: "row",
    backgroundColor: "#6200ee",
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 10,
    alignItems: "center",
    color: "white",
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
    marginLeft: 8,
  },
  infoCard: {
    flexDirection: "row",
    backgroundColor: "#EDE7F6",
    margin: 20,
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
  },
  infoText: {
    flex: 1,
    marginLeft: 10,
    color: "#333",
    fontSize: 14,
    lineHeight: 20,
  },
});
