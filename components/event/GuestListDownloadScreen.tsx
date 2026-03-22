// app/guest-list-download.tsx
import { guestListService } from "@/services/guestListService";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  ProgressBarAndroid,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import * as Progress from "react-native-progress";

export default function GuestListDownloadScreen({ eventId, eventName }: any) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<any>(null);

  useEffect(() => {
    checkStatus();
  }, [eventId]);

  const checkStatus = async () => {
    setLoading(true);
    const status = await guestListService.getGuestListStatus(eventId as string);
    setStatus(status);
    setLoading(false);
  };

  const handleDownload = async () => {
    Alert.alert(
      "Download Guest List",
      `This will download all ${status?.totalGuests || ""} guests to this device for offline check-in. Continue?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Download",
          onPress: async () => {
            setDownloading(true);
            setProgress(0);

            const result = await guestListService.downloadEventGuestList(
              eventId as string,
              (p) => setProgress(p / 100),
            );

            if (result.success) {
              Alert.alert(
                "Success",
                `✅ Downloaded ${result.count} guests successfully`,
                [
                  {
                    text: "Start Scanning",
                    onPress: () =>
                      router.push({
                        pathname: "/event-checkin",
                        params: { eventId, eventName },
                      }),
                  },
                ],
              );
              await checkStatus();
            } else {
              Alert.alert("Error", "Failed to download guest list");
            }

            setDownloading(false);
          },
        },
      ],
    );
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#6200ee" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Ionicons name="cloud-download-outline" size={80} color="#6200ee" />

        <Text style={styles.eventName}>{eventName}</Text>

        <View style={styles.statusCard}>
          <Text style={styles.statusTitle}>Download Status</Text>

          {status?.isDownloaded ? (
            <>
              <View style={styles.statusRow}>
                <Ionicons name="checkmark-circle" size={24} color="#4CAF50" />
                <Text style={styles.statusText}>Guest list downloaded</Text>
              </View>
              <Text style={styles.detailText}>
                {status.downloadedGuests} guests stored locally
              </Text>
              <Text style={styles.detailText}>
                Last sync:{" "}
                {status.lastSyncTime
                  ? new Date(status.lastSyncTime).toLocaleString()
                  : "Never"}
              </Text>
            </>
          ) : (
            <>
              <View style={styles.statusRow}>
                <Ionicons name="alert-circle" size={24} color="#FF9800" />
                <Text style={styles.statusText}>No local data</Text>
              </View>
              <Text style={styles.detailText}>
                Download guest list for offline check-in
              </Text>
            </>
          )}
        </View>

        {downloading && (
          <View style={styles.progressCard}>
            <Text style={styles.progressText}>
              Downloading... {Math.round(progress * 100)}%
            </Text>
            {Platform.OS === "android" ? (
              <ProgressBarAndroid
                styleAttr="Horizontal"
                indeterminate={false}
                progress={progress}
                color="#6200ee"
              />
            ) : (
              <Progress.Bar
                progress={progress}
                width={null}
                color="#6200ee"
                unfilledColor="#e0e0e0"
                borderWidth={0}
                height={8}
                borderRadius={4}
              />
            )}
          </View>
        )}

        <TouchableOpacity
          style={[styles.downloadButton, downloading && styles.disabledButton]}
          onPress={handleDownload}
          disabled={downloading}
        >
          {downloading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons name="cloud-download" size={20} color="#fff" />
              <Text style={styles.downloadButtonText}>
                {status?.isDownloaded
                  ? "Re-download Guest List"
                  : "Download Guest List"}
              </Text>
            </>
          )}
        </TouchableOpacity>

        {status?.isDownloaded && (
          <TouchableOpacity
            style={styles.scanButton}
            onPress={() =>
              router.push({
                pathname: "/event-checkin",
                params: { eventId, eventName },
              })
            }
          >
            <Ionicons name="qr-code" size={20} color="#fff" />
            <Text style={styles.scanButtonText}>Go to Scanner</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  content: {
    flex: 1,
    padding: 20,
    alignItems: "center",
  },
  eventName: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#333",
    marginTop: 20,
    marginBottom: 30,
    textAlign: "center",
  },
  statusCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 20,
    width: "100%",
    marginBottom: 30,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statusTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 15,
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
    gap: 8,
  },
  statusText: {
    fontSize: 16,
    color: "#333",
  },
  detailText: {
    fontSize: 14,
    color: "#666",
    marginTop: 5,
  },
  progressCard: {
    width: "100%",
    marginBottom: 20,
    padding: 15,
    backgroundColor: "#fff",
    borderRadius: 8,
  },
  progressText: {
    fontSize: 14,
    color: "#666",
    marginBottom: 10,
    textAlign: "center",
  },
  downloadButton: {
    backgroundColor: "#6200ee",
    flexDirection: "row",
    padding: 16,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    gap: 8,
  },
  disabledButton: {
    backgroundColor: "#b39ddb",
  },
  downloadButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  scanButton: {
    backgroundColor: "#4CAF50",
    flexDirection: "row",
    padding: 16,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    marginTop: 12,
    gap: 8,
  },
  scanButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
});
