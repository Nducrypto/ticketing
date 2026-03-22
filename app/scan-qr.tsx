// app/scan-qr.tsx
import { useUser } from "@/hooks/useUser";
import { ticketService } from "@/services/tickets";
import { Ionicons } from "@expo/vector-icons";
import { CameraView, useCameraPermissions } from "expo-camera";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export default function ScanQRScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanning, setScanning] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [ticketInfo, setTicketInfo] = useState<any>(null);
  const { currentUser } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (permission && !permission.granted && permission.canAskAgain) {
      requestPermission();
    }
  }, [permission]);

  const handleBarCodeScanned = async ({ data }: { data: string }) => {
    if (!scanning || processing) return;

    setScanning(false);
    setProcessing(true);

    try {
      // Verify the ticket
      const result = await ticketService.verifyTicket(data);

      if (result.success) {
        setTicketInfo(result.ticket);
        setShowResult(true);
      } else {
        Alert.alert(
          "Invalid Ticket",
          result.error || "This ticket is not valid",
          [{ text: "OK", onPress: () => setScanning(true) }],
        );
      }
    } catch (error) {
      Alert.alert("Error", "Failed to verify ticket", [
        { text: "OK", onPress: () => setScanning(true) },
      ]);
    } finally {
      setProcessing(false);
    }
  };

  const handleCheckIn = async () => {
    if (!ticketInfo || !currentUser) return;

    setProcessing(true);
    try {
      const result: any = await ticketService.checkInTicket(
        // ticketInfo.ticketId,
        "tickets",
        currentUser.$id,
      );

      if (result.success) {
        Alert.alert("Success", "Check-in completed successfully", [
          {
            text: "OK",
            onPress: () => {
              setShowResult(false);
              setTicketInfo(null);
              setScanning(true);
            },
          },
        ]);
      } else {
        Alert.alert("Error", result.error || "Failed to check in");
      }
    } catch (error) {
      Alert.alert("Error", "Failed to process check-in");
    } finally {
      setProcessing(false);
    }
  };

  if (!permission?.granted) {
    return (
      <View style={styles.container}>
        <Text style={styles.message}>
          We need camera permission to scan QR codes
        </Text>
        <TouchableOpacity style={styles.button} onPress={requestPermission}>
          <Text style={styles.buttonText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={styles.camera}
        onBarcodeScanned={handleBarCodeScanned}
        barcodeScannerSettings={{
          barcodeTypes: ["qr"],
        }}
      >
        <View style={styles.overlay}>
          <View style={styles.scanArea}>
            <View style={styles.scanFrame} />
          </View>

          <Text style={styles.scanText}>Position QR code within the frame</Text>

          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => router.back()}
          >
            <Ionicons name="close" size={30} color="#fff" />
          </TouchableOpacity>
        </View>
      </CameraView>

      {/* Processing Modal */}
      <Modal visible={processing} transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <ActivityIndicator size="large" color="#6200ee" />
            <Text style={styles.modalText}>Processing...</Text>
          </View>
        </View>
      </Modal>

      {/* Result Modal */}
      <Modal visible={showResult} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.resultModal}>
            <Ionicons
              name={ticketInfo?.checkedIn ? "alert-circle" : "checkmark-circle"}
              size={60}
              color={ticketInfo?.checkedIn ? "#FF9800" : "#4CAF50"}
            />

            <Text style={styles.resultTitle}>
              {ticketInfo?.checkedIn ? "Already Checked In" : "Valid Ticket"}
            </Text>

            {ticketInfo && (
              <View style={styles.ticketInfo}>
                <Text style={styles.ticketEvent}>{ticketInfo.eventName}</Text>
                <Text style={styles.ticketAttendee}>
                  {ticketInfo.attendeeName}
                </Text>
                <Text style={styles.ticketId}>ID: {ticketInfo.ticketId}</Text>

                {ticketInfo.checkedIn && (
                  <Text style={styles.checkedInTime}>
                    Checked in at:{" "}
                    {new Date(ticketInfo.checkedInAt).toLocaleString()}
                  </Text>
                )}
              </View>
            )}

            <View style={styles.resultButtons}>
              {!ticketInfo?.checkedIn && (
                <TouchableOpacity
                  style={[styles.resultButton, styles.checkinButton]}
                  onPress={handleCheckIn}
                >
                  <Text style={styles.resultButtonText}>Process Check-in</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={[styles.resultButton, styles.closeResultButton]}
                onPress={() => {
                  setShowResult(false);
                  setTicketInfo(null);
                  setScanning(true);
                }}
              >
                <Text style={styles.resultButtonText}>
                  {ticketInfo?.checkedIn ? "Close" : "Scan Another"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
  },
  camera: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  scanArea: {
    width: 250,
    height: 250,
    justifyContent: "center",
    alignItems: "center",
  },
  scanFrame: {
    width: 250,
    height: 250,
    borderWidth: 2,
    borderColor: "#fff",
    backgroundColor: "transparent",
    borderRadius: 12,
  },
  scanText: {
    color: "#fff",
    fontSize: 16,
    marginTop: 20,
    textAlign: "center",
  },
  closeButton: {
    position: "absolute",
    top: 50,
    right: 20,
    padding: 10,
  },
  message: {
    textAlign: "center",
    paddingBottom: 10,
    color: "#fff",
  },
  button: {
    backgroundColor: "#6200ee",
    padding: 15,
    borderRadius: 10,
    marginTop: 20,
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
    textAlign: "center",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: "#fff",
    padding: 30,
    borderRadius: 10,
    alignItems: "center",
  },
  modalText: {
    marginTop: 15,
    fontSize: 16,
    color: "#333",
  },
  resultModal: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 24,
    width: "90%",
    maxWidth: 400,
    alignItems: "center",
  },
  resultTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#333",
    marginTop: 15,
    marginBottom: 20,
  },
  ticketInfo: {
    width: "100%",
    marginBottom: 20,
  },
  ticketEvent: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    textAlign: "center",
    marginBottom: 8,
  },
  ticketAttendee: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
    marginBottom: 4,
  },
  ticketId: {
    fontSize: 14,
    color: "#999",
    textAlign: "center",
  },
  checkedInTime: {
    fontSize: 12,
    color: "#FF9800",
    textAlign: "center",
    marginTop: 8,
  },
  resultButtons: {
    width: "100%",
    gap: 10,
  },
  resultButton: {
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
  },
  checkinButton: {
    backgroundColor: "#4CAF50",
  },
  closeResultButton: {
    backgroundColor: "#6200ee",
  },
  resultButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
});
