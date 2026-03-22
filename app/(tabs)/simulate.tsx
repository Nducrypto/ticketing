import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  TextInput,
  Alert,
  Platform,
} from "react-native";
import { loadTestService } from "@/utils/loadTestUtils";
import { ticketService } from "@/services/tickets";
import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";
const Simulate = () => {
  const [isRunning, setIsRunning] = useState(false);
  const [report, setReport] = useState("");
  const [progress, setProgress] = useState("");

  const eventId = "69b716b3003afb5ab7a1";
  const userId = "69b3205300273a2014d5";
  const usersPerMinute = 10;
  const totalUsers = 500;
  const timeWindowMinutes = totalUsers / usersPerMinute; // = 5 minutes
  const timeWindowHours = timeWindowMinutes / 60; // = 0.08333 hours
  const [config, setConfig] = useState({
    totalUsers: "5000",
    timeWindowHours: "3", // 3 hours instead of 2
    batchSize: "15",
    eventId,
    checkedInBy: userId,
    offlinePercentage: "20",
  });
  const createMultipleTickets = async (
    count: number,
    eventId: string,
    userId: string,
  ) => {
    const ticketIds = [];

    for (let i = 0; i < count; i++) {
      try {
        // Create a real ticket using your ticketService
        const result = await ticketService.createTicket(
          {
            eventId: eventId,
            userId,
            attendeeName: `Test User ${i}`,
            attendeeEmail: `test${i}@example.com`,
            quantity: 1,
            totalPrice: 10,

            qrCode: "126e77",
            qrCodeData: "hello",
            status: "active",
            purchaseDate: new Date(),
            eventDate: new Date(),
            checkedIn: false,

            eventName: "Test running",
          },
          1,
        );

        if (result.success && result.ticket) {
          ticketIds.push(result.ticket.$id);
          console.log(`✅ Created ticket ${i + 1}: ${result.ticket.$id}`);
        } else {
          console.log(`❌ Failed to create ticket ${i + 1}:`, result.error);
        }
      } catch (error) {
        console.log(`❌ Error creating ticket ${i + 1}:`, error);
      }
    }

    return ticketIds;
  };
  const runLoadTest = async () => {
    if (!config.eventId.trim() || !config.checkedInBy.trim()) {
      Alert.alert("Error", "Please enter Event ID and Checked In By User ID");
      return;
    }

    setIsRunning(true);
    setReport("");

    try {
      // First, create real tickets for testing
      setProgress(`Creating ${config.totalUsers} test tickets...`);
      const ticketIds = await createMultipleTickets(
        parseInt(config.totalUsers),
        config.eventId.trim(),
        config.checkedInBy.trim(),
      );

      if (ticketIds.length === 0) {
        throw new Error("Failed to create any test tickets");
      }

      setProgress(`Created ${ticketIds.length} tickets, starting test...`);

      const testConfig = {
        totalUsers: ticketIds.length,
        timeWindowHours: parseFloat(config.timeWindowHours),
        batchSize: parseInt(config.batchSize),
        eventId: config.eventId.trim(),
        checkedInBy: config.checkedInBy.trim(),
        simulateOffline: true,
        offlinePercentage: parseInt(config.offlinePercentage),
      };

      // Now modify your loadTestService to use these real ticket IDs
      // You'll need to pass ticketIds to the runLoadTest function

      // For now, let's modify the loadTestService to accept ticket IDs
      const startTime = Date.now();
      const result = await loadTestService.runLoadTestWithTickets(
        testConfig,
        ticketIds,
      );
      const endTime = Date.now();

      // Rest of your code...
    } catch (error: any) {
      console.error("Test error:", error);
      setReport(`❌ Test failed: ${error?.message || "Unknown error"}`);
    } finally {
      setIsRunning(false);
    }
  };
  //   const runLoadTest = async () => {
  //     if (!config.eventId || !config.checkedInBy) {
  //       Alert.alert("Error", "Please enter Event ID and Checked In By User ID");
  //       return;
  //     }

  //     setIsRunning(true);
  //     setReport("");
  //     setProgress("Initializing test...");

  //     try {
  //       const testConfig = {
  //         totalUsers: parseInt(config.totalUsers),
  //         timeWindowHours: parseInt(config.timeWindowHours),
  //         batchSize: parseInt(config.batchSize),
  //         eventId: config.eventId,
  //         checkedInBy: config.checkedInBy,
  //         simulateOffline: true,
  //         offlinePercentage: parseInt(config.offlinePercentage),
  //       };

  //       setProgress(
  //         `Running test for ${testConfig.totalUsers.toLocaleString()} users...`,
  //       );

  //       // Run the main load test
  //       const startTime = Date.now();
  //       const result = await loadTestService.runLoadTest(testConfig);
  //       const endTime = Date.now();

  //       // Generate report
  //       const reportText = loadTestService.generateReport(result);
  //       setReport(reportText);

  //       // Test outbox sync
  //       if (result.offlineSaved > 0) {
  //         setProgress("Testing outbox sync...");
  //         const syncResult = await loadTestService.testOutboxSyncPerformance();

  //         setReport(
  //           (prev) =>
  //             prev +
  //             `
  // 🔥 CONCURRENT STRESS TEST (100 users)
  // ───────────────────────────────────────────────
  // Average Time:       ${avgStressTime.toFixed(2)}ms
  // Best Iteration:     ${Math.min(...stressResults.map((r) => r.time))}ms
  // Worst Iteration:    ${Math.max(...stressResults.map((r) => r.time))}ms

  // Iteration Details:
  // ${stressResults
  //   .map(
  //     (r) =>
  //       `  • Iteration ${r.iteration}: ${r.successful}/${r.total} (${r.offline} offline) - ${r.time}ms`,
  //   )
  //   .join("\n")}
  // `,
  //         );
  //       }

  //       // Run stress test
  //       setProgress("Running concurrent stress test...");
  //       const stressResults = await loadTestService.stressTestConcurrent(
  //         testConfig.eventId,
  //         testConfig.checkedInBy,
  //         100,
  //         3,
  //       );

  //       const avgStressTime =
  //         stressResults.reduce((acc, r) => acc + r.time, 0) /
  //         stressResults.length;

  //       setReport(
  //         (prev) =>
  //           prev +
  //           `

  // ${stressResults
  //   .map(
  //     (r) =>
  //       `  • Iteration ${r.iteration}: ${r.successful}/${r.total} (${r.offline} offline) - ${r.time}ms`,
  //   )
  //   .join("\n")}
  // `,
  //       );

  //       setProgress(
  //         `Test completed in ${((endTime - startTime) / 1000).toFixed(2)}s`,
  //       );
  //     } catch (error: any) {
  //       setReport(`❌ Test failed: ${error?.message || "Unknown error"}`);
  //     } finally {
  //       setIsRunning(false);
  //     }
  //   };

  const exportReport = async () => {
    if (!report) return;

    try {
      // Use document directory for iOS/Android
      const fileName = `load-test-report-${Date.now()}.txt`;

      // Get the correct document directory
      const fileUri = "";

      //   const fileUri = FileSystem.documentDirectory
      //     ? `${FileSystem.documentDirectory}${fileName}`
      //     : `${FileSystem.cacheDirectory}${fileName}`;

      await FileSystem.writeAsStringAsync(fileUri, report);

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri);
      } else {
        Alert.alert("Report Saved", `Report saved to: ${fileUri}`);
      }
    } catch (error) {
      console.error("Export error:", error);
      Alert.alert("Error", "Failed to export report");
    }
  };

  const checkOutboxStatus = async () => {
    try {
      const status = await ticketService.getOutboxStatus();

      // Type guard to check if status has pending and total properties
      if ("pending" in status && "total" in status) {
        Alert.alert(
          "Outbox Status",
          `Pending: ${status.pending}\nTotal: ${status.total}`,
        );
      } else if ("error" in status) {
        Alert.alert("Error", "Failed to get outbox status");
      }
    } catch (error) {
      Alert.alert("Error", "Failed to get outbox status");
    }
  };
  return (
    <ScrollView style={{ flex: 1, backgroundColor: "#f9fafb" }}>
      <View style={{ padding: 16 }}>
        <Text style={{ fontSize: 24, fontWeight: "bold", marginBottom: 24 }}>
          🎟️ Check-In Load Tester
        </Text>

        {/* Configuration Form */}
        <View
          style={{
            backgroundColor: "white",
            borderRadius: 8,
            padding: 16,
            marginBottom: 16,
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.1,
            shadowRadius: 4,
            elevation: 3,
          }}
        >
          <Text style={{ fontSize: 18, fontWeight: "600", marginBottom: 16 }}>
            Test Configuration
          </Text>

          <View style={{ marginBottom: 12 }}>
            <Text style={{ fontSize: 14, fontWeight: "500", marginBottom: 4 }}>
              Event ID *
            </Text>
            <TextInput
              style={{
                borderWidth: 1,
                borderColor: "#d1d5db",
                borderRadius: 8,
                padding: 8,
              }}
              value={config.eventId}
              onChangeText={(text) => setConfig({ ...config, eventId: text })}
              placeholder="Enter event ID"
            />
          </View>

          <View style={{ marginBottom: 12 }}>
            <Text style={{ fontSize: 14, fontWeight: "500", marginBottom: 4 }}>
              Checked In By User ID *
            </Text>
            <TextInput
              style={{
                borderWidth: 1,
                borderColor: "#d1d5db",
                borderRadius: 8,
                padding: 8,
              }}
              value={config.checkedInBy}
              onChangeText={(text) =>
                setConfig({ ...config, checkedInBy: text })
              }
              placeholder="Enter user ID"
            />
          </View>

          <View style={{ flexDirection: "row", marginBottom: 12 }}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text
                style={{ fontSize: 14, fontWeight: "500", marginBottom: 4 }}
              >
                Total Users
              </Text>
              <TextInput
                style={{
                  borderWidth: 1,
                  borderColor: "#d1d5db",
                  borderRadius: 8,
                  padding: 8,
                }}
                value={config.totalUsers}
                onChangeText={(text) =>
                  setConfig({ ...config, totalUsers: text })
                }
                keyboardType="numeric"
              />
            </View>

            <View style={{ flex: 1 }}>
              <Text
                style={{ fontSize: 14, fontWeight: "500", marginBottom: 4 }}
              >
                Time Window (hrs)
              </Text>
              <TextInput
                style={{
                  borderWidth: 1,
                  borderColor: "#d1d5db",
                  borderRadius: 8,
                  padding: 8,
                }}
                value={config.timeWindowHours}
                onChangeText={(text) =>
                  setConfig({ ...config, timeWindowHours: text })
                }
                keyboardType="numeric"
              />
            </View>
          </View>

          <View style={{ flexDirection: "row", marginBottom: 12 }}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text
                style={{ fontSize: 14, fontWeight: "500", marginBottom: 4 }}
              >
                Batch Size
              </Text>
              <TextInput
                style={{
                  borderWidth: 1,
                  borderColor: "#d1d5db",
                  borderRadius: 8,
                  padding: 8,
                }}
                value={config.batchSize}
                onChangeText={(text) =>
                  setConfig({ ...config, batchSize: text })
                }
                keyboardType="numeric"
              />
            </View>

            <View style={{ flex: 1 }}>
              <Text
                style={{ fontSize: 14, fontWeight: "500", marginBottom: 4 }}
              >
                Offline %
              </Text>
              <TextInput
                style={{
                  borderWidth: 1,
                  borderColor: "#d1d5db",
                  borderRadius: 8,
                  padding: 8,
                }}
                value={config.offlinePercentage}
                onChangeText={(text) =>
                  setConfig({ ...config, offlinePercentage: text })
                }
                keyboardType="numeric"
              />
            </View>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={{ flexDirection: "row", marginBottom: 16 }}>
          <TouchableOpacity
            style={{
              flex: 1,
              backgroundColor: "#3b82f6",
              borderRadius: 8,
              padding: 12,
              marginRight: 8,
              opacity: isRunning ? 0.5 : 1,
            }}
            onPress={runLoadTest}
            disabled={isRunning}
          >
            <Text
              style={{ color: "white", textAlign: "center", fontWeight: "600" }}
            >
              {isRunning ? "RUNNING..." : "🚀 RUN LOAD TEST"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={{ backgroundColor: "#6b7280", borderRadius: 8, padding: 12 }}
            onPress={checkOutboxStatus}
          >
            <Text style={{ color: "white", textAlign: "center" }}>
              📦 OUTBOX
            </Text>
          </TouchableOpacity>
        </View>

        {/* Progress */}
        {isRunning && (
          <View
            style={{
              backgroundColor: "#eff6ff",
              borderRadius: 8,
              padding: 16,
              marginBottom: 16,
            }}
          >
            <ActivityIndicator size="large" color="#3b82f6" />
            <Text
              style={{ textAlign: "center", marginTop: 8, color: "#1d4ed8" }}
            >
              {progress}
            </Text>
          </View>
        )}

        {/* Export Button */}
        {report !== "" && !isRunning && (
          <TouchableOpacity
            style={{
              backgroundColor: "#10b981",
              borderRadius: 8,
              padding: 12,
              marginBottom: 16,
            }}
            onPress={exportReport}
          >
            <Text
              style={{ color: "white", textAlign: "center", fontWeight: "600" }}
            >
              📤 EXPORT REPORT
            </Text>
          </TouchableOpacity>
        )}

        {/* Report */}
        {report !== "" && (
          <View
            style={{ backgroundColor: "#000000", borderRadius: 8, padding: 16 }}
          >
            <ScrollView horizontal>
              <Text
                style={{
                  color: "#4ade80",
                  fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
                  fontSize: 12,
                }}
              >
                {report}
              </Text>
            </ScrollView>
          </View>
        )}

        {/* Warning */}
        <View
          style={{
            marginTop: 16,
            backgroundColor: "#fef3c7",
            borderRadius: 8,
            padding: 12,
          }}
        >
          <Text style={{ color: "#92400e", fontSize: 12 }}>
            ⚠️ This test will make real API calls. Make sure you're using test
            data and monitoring your Appwrite usage limits.
          </Text>
        </View>
      </View>
    </ScrollView>
  );
};

export default Simulate;
