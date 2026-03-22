// app/event-checkin.tsx
import GuestListDownloadScreen from "@/components/event/GuestListDownloadScreen";
import { databases, Query } from "@/config/appWrite";
import { useSyncManager } from "@/hooks/useSyncManager";
import { useUser } from "@/hooks/useUser";
import { eventService } from "@/services/eventService";
import { ticketService } from "@/services/tickets";
import { executeScan } from "@/utils/scanHandler";
import { Ionicons } from "@expo/vector-icons";
import { CameraView, useCameraPermissions } from "expo-camera";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const DATABASE_ID = process.env.EXPO_PUBLIC_APPWRITE_DATABASE_ID!;

export default function EventCheckInScreen() {
  useSyncManager();
  const { eventId, eventName }: any = useLocalSearchParams();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanning, setScanning] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [ticketInfo, setTicketInfo] = useState<any>(null);
  const [eventStats, setEventStats] = useState<any>(null);
  const [recentCheckins, setRecentCheckins] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState("scanner");
  const { currentUser } = useUser();
  const [autoCheckin, setAutoCheckin] = useState(true);
  const [lastCheckin, setLastCheckin] = useState<any>(null);
  const [showSettings, setShowSettings] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (eventId) {
      fetchEventStats();
      fetchRecentCheckins();
    }
  }, [eventId]);

  useEffect(() => {
    if (permission && !permission.granted && permission.canAskAgain) {
      requestPermission();
    }
  }, [permission]);

  const fetchEventStats = async () => {
    try {
      const { event }: any = await eventService.getEventById(eventId as string);
      const stats = await ticketService.getEventStats(eventId as string);

      setEventStats({
        ...stats.stats,
        eventName: event.title || eventName,
        totalTickets: event.totalTickets,
        soldTickets: event.soldTickets,
      });
    } catch (error) {
      console.error("Error fetching stats:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const fetchRecentCheckins = async () => {
    try {
      const tickets = await databases.listDocuments(
        DATABASE_ID,
        process.env.EXPO_PUBLIC_APPWRITE_TICKETS_COLLECTION_ID!,
        [
          Query.equal("eventId", eventId as string),
          Query.equal("checkedIn", true),
          Query.orderDesc("checkedInAt"),
          Query.limit(10),
        ],
      );

      setRecentCheckins(tickets.documents);
    } catch (error) {
      console.error("Error fetching check-ins:", error);
    }
  };

  const handleBarCodeScanned = ({ data }: { data: string }) => {
    if (!scanning || processing || !currentUser) return;

    setScanning(false);
    setProcessing(true);

    executeScan({
      data,
      currentUser,
      eventId,
      onSuccess: (result) => {
        setTicketInfo(result.ticket);
        setShowResult(true);
        setLastCheckin(result.ticket);

        if (result.offline) {
          Alert.alert(
            "✓ Saved Offline",
            "Check-in saved locally. Will sync when online.",
            [{ text: "OK" }],
          );
        }

        // Auto-dismiss after 1.5 seconds
        setTimeout(() => {
          setShowResult(false);
          setTicketInfo(null);
          setScanning(true);
        }, 1500);
      },
      onError: (message) => {
        Alert.alert("Check-in Failed", message, [
          { text: "OK", onPress: () => setScanning(true) },
        ]);
      },
      onComplete: () => {
        setProcessing(false);
      },
    });
  };

  const handleUndoLastCheckin = async () => {
    if (!lastCheckin) return;

    Alert.alert(
      "Undo Check-in",
      `Undo check-in for ${lastCheckin.attendeeName}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Undo",
          style: "destructive",
          onPress: async () => {
            try {
              await ticketService.undoCheckIn(lastCheckin.$id);
              setLastCheckin(null);
              await Promise.all([fetchEventStats(), fetchRecentCheckins()]);
              Alert.alert("Success", "Check-in undone");
            } catch (error) {
              Alert.alert("Error", "Failed to undo check-in");
            }
          },
        },
      ],
    );
  };

  const onRefresh = () => {
    setRefreshing(true);
    Promise.all([fetchEventStats(), fetchRecentCheckins()]);
  };

  const ScannerView = () => (
    <View style={styles.scannerContainer}>
      {!scanning ? (
        <View style={styles.scannerStart}>
          <Ionicons name="qr-code" size={80} color="#6200ee" />
          <Text style={styles.scannerTitle}>Start Scanning</Text>
          <Text style={styles.scannerDescription}>
            Scan attendee tickets to check them into the event
          </Text>

          {/* Auto-checkin toggle button */}
          <TouchableOpacity
            style={styles.autoCheckinToggle}
            onPress={() => setAutoCheckin(!autoCheckin)}
          >
            <View style={styles.autoCheckinIndicator}>
              <Ionicons
                name={autoCheckin ? "flash" : "flash-off"}
                size={20}
                color={autoCheckin ? "#4CAF50" : "#999"}
              />
              <Text
                style={[
                  styles.autoCheckinText,
                  { color: autoCheckin ? "#4CAF50" : "#999" },
                ]}
              >
                Auto-checkin {autoCheckin ? "ON" : "OFF"}
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.startScanButton}
            onPress={() => setScanning(true)}
          >
            <Text style={styles.startScanButtonText}>Start Scanner</Text>
          </TouchableOpacity>

          {/* Undo button for last checkin */}
          {lastCheckin && (
            <TouchableOpacity
              style={styles.undoButton}
              onPress={handleUndoLastCheckin}
            >
              <Ionicons
                name={
                  ticketInfo?.checkedIn ? "alert-circle" : "checkmark-circle"
                }
                size={20}
                color="#FF9800"
              />
              <Text style={styles.undoButtonText}>Undo Last Check-in</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <View style={styles.activeScanner}>
          <CameraView
            style={styles.camera}
            onBarcodeScanned={handleBarCodeScanned}
            barcodeScannerSettings={{
              barcodeTypes: ["qr"],
            }}
          >
            <View style={styles.cameraOverlay}>
              {/* Auto-checkin indicator on camera */}
              <View style={styles.cameraStatus}>
                <View
                  style={[
                    styles.statusBadge,
                    { backgroundColor: autoCheckin ? "#4CAF50" : "#FF9800" },
                  ]}
                >
                  <Ionicons
                    name={autoCheckin ? "flash" : "flash-off"}
                    size={16}
                    color="#fff"
                  />
                  <Text style={styles.statusBadgeText}>
                    {autoCheckin ? "Auto" : "Manual"}
                  </Text>
                </View>
              </View>

              {/* Settings button on camera */}
              <TouchableOpacity
                style={styles.cameraSettingsButton}
                onPress={() => setShowSettings(true)}
              >
                <Ionicons name="settings-outline" size={24} color="#fff" />
              </TouchableOpacity>

              <View style={styles.scanFrame} />
              <Text style={styles.scanHint}>
                Position QR code within the frame
              </Text>
              <TouchableOpacity
                style={styles.closeScannerButton}
                onPress={() => setScanning(false)}
              >
                <Ionicons name="close" size={30} color="#fff" />
              </TouchableOpacity>
            </View>
          </CameraView>
        </View>
      )}
    </View>
  );

  const StatsView = () => (
    <ScrollView
      style={styles.statsContainer}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {eventStats && (
        <>
          <View style={styles.statsHeader}>
            <Text style={styles.statsEventName}>{eventStats.title}</Text>
          </View>

          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>
                {eventStats.totalTickets || 0}
              </Text>
              <Text style={styles.statLabel}>Total Capacity</Text>
            </View>

            <View style={styles.statCard}>
              <Text style={styles.statValue}>
                {eventStats.soldTickets || 0}
              </Text>
              <Text style={styles.statLabel}>Tickets Sold</Text>
            </View>

            <View style={styles.statCard}>
              <Text style={styles.statValue}>{eventStats.checkedIn || 0}</Text>
              <Text style={styles.statLabel}>Checked In</Text>
            </View>

            <View style={styles.statCard}>
              <Text style={styles.statValue}>
                {eventStats.percentage?.toFixed(1)}%
              </Text>
              <Text style={styles.statLabel}>Attendance Rate</Text>
            </View>
          </View>

          <View style={styles.progressSection}>
            <Text style={styles.sectionTitle}>Check-in Progress</Text>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${eventStats.percentage || 0}%` },
                ]}
              />
            </View>
            <View style={styles.progressLabels}>
              <Text style={styles.progressLabel}>
                {eventStats.checkedIn || 0} checked in
              </Text>
              <Text style={styles.progressLabel}>
                {eventStats.soldTickets - eventStats.checkedIn || 0} remaining
              </Text>
            </View>
          </View>
        </>
      )}
    </ScrollView>
  );

  const HistoryView = () => (
    <ScrollView
      style={styles.historyContainer}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <Text style={styles.sectionTitle}>Recent Check-ins</Text>

      {recentCheckins.length === 0 ? (
        <View style={styles.emptyHistory}>
          <Ionicons name="time-outline" size={50} color="#ccc" />
          <Text style={styles.emptyHistoryText}>No check-ins yet</Text>
        </View>
      ) : (
        recentCheckins.map((checkin, index) => (
          <View key={index} style={styles.checkinItem}>
            <View style={styles.checkinIcon}>
              <Ionicons name="checkmark-circle" size={24} color="#4CAF50" />
            </View>
            <View style={styles.checkinInfo}>
              <Text style={styles.checkinName}>{checkin.attendeeName}</Text>
              <Text style={styles.checkinEmail}>{checkin.attendeeEmail}</Text>
              <Text style={styles.checkinTime}>
                {new Date(checkin.checkedInAt).toLocaleString()}
              </Text>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );

  // Settings Modal
  const SettingsModal = () => (
    <Modal visible={showSettings} transparent animationType="slide">
      <View style={styles.modalOverlay}>
        <View style={styles.settingsModal}>
          <View style={styles.settingsHeader}>
            <Text style={styles.settingsTitle}>Scanner Settings</Text>
            <TouchableOpacity onPress={() => setShowSettings(false)}>
              <Ionicons name="close" size={24} color="#333" />
            </TouchableOpacity>
          </View>

          <View style={styles.settingsOption}>
            <View style={styles.settingsOptionInfo}>
              <Text style={styles.settingsOptionLabel}>Auto Check-in</Text>
              <Text style={styles.settingsOptionDescription}>
                Automatically check in valid tickets without confirmation
              </Text>
            </View>
            <TouchableOpacity
              style={[
                styles.settingsToggle,
                { backgroundColor: autoCheckin ? "#4CAF50" : "#ccc" },
              ]}
              onPress={() => setAutoCheckin(!autoCheckin)}
            >
              <View
                style={[
                  styles.settingsToggleCircle,
                  { transform: [{ translateX: autoCheckin ? 20 : 0 }] },
                ]}
              />
            </TouchableOpacity>
          </View>

          <View style={styles.settingsOption}>
            <View style={styles.settingsOptionInfo}>
              <Text style={styles.settingsOptionLabel}>Sound Effects</Text>
              <Text style={styles.settingsOptionDescription}>
                Play sound on successful scan
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.settingsToggle, { backgroundColor: "#ccc" }]}
            >
              <View
                style={[
                  styles.settingsToggleCircle,
                  { transform: [{ translateX: 0 }] },
                ]}
              />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.settingsDoneButton}
            onPress={() => setShowSettings(false)}
          >
            <Text style={styles.settingsDoneButtonText}>Done</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  return (
    <View style={styles.container}>
      {/* Header with back button and event name */}
      <View style={styles.header}>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {eventName || "Event Check-in"}
        </Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Tab Navigation */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tab, activeTab === "scanner" && styles.activeTab]}
          onPress={() => setActiveTab("scanner")}
        >
          <Ionicons
            name="qr-code-outline"
            size={20}
            color={activeTab === "scanner" ? "#6200ee" : "#666"}
          />
          <Text
            style={[
              styles.tabText,
              activeTab === "scanner" && styles.activeTabText,
            ]}
          >
            Scanner
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === "guest_download" && styles.activeTab,
          ]}
          onPress={() => setActiveTab("guest_download")}
        >
          <Ionicons
            name="cloud-download"
            size={20}
            color={activeTab === "guest_download" ? "#6200ee" : "#666"}
          />
          <Text
            style={[
              styles.tabText,
              activeTab === "guest_download" && styles.activeTabText,
            ]}
          >
            Offline
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === "stats" && styles.activeTab]}
          onPress={() => setActiveTab("stats")}
        >
          <Ionicons
            name="stats-chart-outline"
            size={20}
            color={activeTab === "stats" ? "#6200ee" : "#666"}
          />
          <Text
            style={[
              styles.tabText,
              activeTab === "stats" && styles.activeTabText,
            ]}
          >
            Stats
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === "history" && styles.activeTab]}
          onPress={() => setActiveTab("history")}
        >
          <Ionicons
            name="time-outline"
            size={20}
            color={activeTab === "history" ? "#6200ee" : "#666"}
          />
          <Text
            style={[
              styles.tabText,
              activeTab === "history" && styles.activeTabText,
            ]}
          >
            History
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      <View style={styles.content}>
        {activeTab === "scanner" && <ScannerView />}
        {activeTab === "stats" && <StatsView />}
        {activeTab === "history" && <HistoryView />}
        {activeTab === "guest_download" && (
          <GuestListDownloadScreen event={eventName} eventId={eventId} />
        )}
      </View>

      {/* Processing Modal */}
      <Modal visible={processing} transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <ActivityIndicator size="large" color="#6200ee" />
            <Text style={styles.modalText}>Processing...</Text>
          </View>
        </View>
      </Modal>

      {/* Result Modal - Conditional rendering based on autoCheckin mode */}
      <Modal visible={showResult} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.resultModal}>
            {autoCheckin && ticketInfo?.checkedIn ? (
              // Auto-checkin success view
              <>
                <Ionicons name="checkmark-circle" size={80} color="#4CAF50" />
                <Text style={styles.resultTitle}>✓ Checked In</Text>
                <Text style={styles.autoSuccessText}>
                  {ticketInfo?.attendeeName} has been admitted
                </Text>
                <Text style={styles.autoHint}>Scanning next ticket...</Text>
              </>
            ) : (
              // Manual checkin view
              <>
                <Ionicons
                  name={
                    ticketInfo?.checkedIn ? "alert-circle" : "checkmark-circle"
                  }
                  size={60}
                  color={ticketInfo?.checkedIn ? "#FF9800" : "#4CAF50"}
                />

                <Text style={styles.resultTitle}>
                  {ticketInfo?.checkedIn
                    ? "Already Checked In"
                    : "Valid Ticket"}
                </Text>

                {ticketInfo && (
                  <View style={styles.ticketInfo}>
                    <Text style={styles.ticketEvent}>
                      {ticketInfo.eventName}
                    </Text>
                    <Text style={styles.ticketAttendee}>
                      {ticketInfo.attendeeName}
                    </Text>
                    <Text style={styles.ticketEmail}>
                      {ticketInfo.attendeeEmail}
                    </Text>
                    <Text style={styles.ticketId}>
                      ID: {ticketInfo.ticketId}
                    </Text>

                    {ticketInfo.checkedIn && (
                      <Text style={styles.checkedInTime}>
                        Checked in at:{" "}
                        {new Date(ticketInfo.checkedInAt).toLocaleString()}
                      </Text>
                    )}
                  </View>
                )}

                <View style={styles.resultButtons}>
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
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Settings Modal */}
      <SettingsModal />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    flex: 1,
    textAlign: "center",
    marginHorizontal: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  tabBar: {
    flexDirection: "row",
    backgroundColor: "#fff",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  tab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    gap: 6,
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: "#6200ee",
  },
  tabText: {
    fontSize: 14,
    color: "#666",
  },
  activeTabText: {
    color: "#6200ee",
    fontWeight: "600",
  },
  content: {
    flex: 1,
  },
  scannerContainer: {
    flex: 1,
    backgroundColor: "#000",
  },
  scannerStart: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fff",
    padding: 20,
  },
  scannerTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#333",
    marginTop: 20,
    marginBottom: 10,
  },
  scannerDescription: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
    marginBottom: 30,
  },
  autoCheckinToggle: {
    marginBottom: 20,
  },
  autoCheckinIndicator: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: "#f0f0f0",
    borderRadius: 20,
  },
  autoCheckinText: {
    fontSize: 14,
    fontWeight: "500",
  },
  startScanButton: {
    backgroundColor: "#6200ee",
    paddingHorizontal: 40,
    paddingVertical: 15,
    borderRadius: 10,
  },
  startScanButtonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
  undoButton: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 20,
    padding: 12,
    backgroundColor: "#FFF3E0",
    borderRadius: 8,
    gap: 8,
  },
  undoButtonText: {
    color: "#FF9800",
    fontSize: 14,
    fontWeight: "600",
  },
  activeScanner: {
    flex: 1,
  },
  camera: {
    flex: 1,
  },
  cameraOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  cameraStatus: {
    position: "absolute",
    top: 50,
    left: 20,
    zIndex: 10,
  },
  cameraSettingsButton: {
    position: "absolute",
    top: 50,
    right: 20,
    zIndex: 10,
    padding: 10,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  statusBadgeText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },
  scanFrame: {
    width: 250,
    height: 250,
    borderWidth: 2,
    borderColor: "#fff",
    borderRadius: 12,
  },
  scanHint: {
    color: "#fff",
    fontSize: 16,
    marginTop: 20,
  },
  closeScannerButton: {
    position: "absolute",
    top: 50,
    right: 60,
    padding: 10,
  },
  statsContainer: {
    flex: 1,
    padding: 16,
  },
  statsHeader: {
    marginBottom: 20,
  },
  statsEventName: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    minWidth: "45%",
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statValue: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#6200ee",
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: "#666",
    textAlign: "center",
  },
  progressSection: {
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 12,
  },
  progressBar: {
    height: 8,
    backgroundColor: "#f0f0f0",
    borderRadius: 4,
    overflow: "hidden",
    marginBottom: 8,
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#4CAF50",
  },
  progressLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  progressLabel: {
    fontSize: 12,
    color: "#666",
  },
  historyContainer: {
    flex: 1,
    padding: 16,
  },
  emptyHistory: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 50,
  },
  emptyHistoryText: {
    fontSize: 16,
    color: "#999",
    marginTop: 10,
  },
  checkinItem: {
    flexDirection: "row",
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  checkinIcon: {
    marginRight: 12,
  },
  checkinInfo: {
    flex: 1,
  },
  checkinName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 2,
  },
  checkinEmail: {
    fontSize: 12,
    color: "#666",
    marginBottom: 4,
  },
  checkinTime: {
    fontSize: 10,
    color: "#999",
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
  ticketEmail: {
    fontSize: 14,
    color: "#999",
    textAlign: "center",
    marginBottom: 8,
  },
  ticketId: {
    fontSize: 12,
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
  autoSuccessText: {
    fontSize: 18,
    color: "#333",
    textAlign: "center",
    marginTop: 10,
    marginBottom: 20,
  },
  autoHint: {
    fontSize: 14,
    color: "#666",
    marginTop: 10,
  },
  settingsModal: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 24,
    width: "90%",
    maxWidth: 400,
  },
  settingsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  settingsTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
  },
  settingsOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  settingsOptionInfo: {
    flex: 1,
    marginRight: 16,
  },
  settingsOptionLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 4,
  },
  settingsOptionDescription: {
    fontSize: 12,
    color: "#666",
  },
  settingsToggle: {
    width: 44,
    height: 24,
    borderRadius: 12,
    justifyContent: "center",
  },
  settingsToggleCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#fff",
    marginHorizontal: 2,
  },
  settingsDoneButton: {
    backgroundColor: "#6200ee",
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 10,
  },
  settingsDoneButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
});
