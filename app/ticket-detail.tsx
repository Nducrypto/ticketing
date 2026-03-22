// app/ticket-details.tsx
import { ticketService } from "@/services/tickets";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import QRCode from "react-native-qrcode-svg";

export default function TicketDetailsScreen() {
  const { ticketId } = useLocalSearchParams();
  const router = useRouter();
  const [ticket, setTicket] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTicket();
    const unsubscribe = ticketService.subscribeToEvent(
      ticketId as string,
      (updatedEvent) => {
        setTicket(updatedEvent);
      },
    );

    return () => {
      unsubscribe();
    };
  }, [ticketId]);

  const fetchTicket = async () => {
    const result = await ticketService.getTicket(ticketId as string);
    if (result.success) {
      setTicket(result.ticket);
    } else {
      Alert.alert("Error", "Ticket not found");
      router.back();
    }
    setLoading(false);
  };

  const getStatusColor = () => {
    if (ticket?.checkedIn) return "#4CAF50";
    switch (ticket?.status) {
      case "active":
        return "#FF9800";
      case "used":
        return "#4CAF50";
      case "cancelled":
        return "#F44336";
      default:
        return "#999";
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6200ee" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Your Ticket</Text>
        <View
          style={[styles.statusBadge, { backgroundColor: getStatusColor() }]}
        >
          <Text style={styles.statusText}>
            {ticket?.checkedIn ? "Checked In" : ticket?.status}
          </Text>
        </View>
      </View>

      <View style={styles.qrSection}>
        <View style={styles.qrWrapper}>
          <QRCode
            value={
              ticket?.qrCodeData ||
              JSON.stringify({
                ticketId: ticket?.ticketId,
                userId: ticket?.userId,
                eventId: ticket?.eventId,
                purchaseDate: ticket?.purchaseDate,
              })
            }
            size={250}
            color="#000"
            backgroundColor="#fff"
            ecl="H"
          />
        </View>
        <Text style={styles.qrHint}>
          Present this QR code at the event entrance
        </Text>
      </View>

      <View style={styles.detailsSection}>
        <Text style={styles.sectionTitle}>Event Details</Text>

        <View style={styles.detailRow}>
          <Ionicons name="calendar-outline" size={20} color="#6200ee" />
          <View style={styles.detailContent}>
            <Text style={styles.detailLabel}>Date & Time</Text>
            <Text style={styles.detailValue}>
              {new Date(ticket?.eventDate).toLocaleDateString("en-US", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </Text>
          </View>
        </View>

        <View style={styles.detailRow}>
          <Ionicons name="person-outline" size={20} color="#6200ee" />
          <View style={styles.detailContent}>
            <Text style={styles.detailLabel}>Attendee</Text>
            <Text style={styles.detailValue}>{ticket?.attendeeName}</Text>
            <Text style={styles.detailSubValue}>{ticket?.attendeeEmail}</Text>
          </View>
        </View>

        <View style={styles.detailRow}>
          <Ionicons name="pricetag-outline" size={20} color="#6200ee" />
          <View style={styles.detailContent}>
            <Text style={styles.detailLabel}>Ticket ID</Text>
            <Text style={styles.detailValue}>{ticket?.ticketId}</Text>
          </View>
        </View>

        {ticket?.checkedIn && (
          <View style={styles.detailRow}>
            <Ionicons
              name="checkmark-circle-outline"
              size={20}
              color="#4CAF50"
            />
            <View style={styles.detailContent}>
              <Text style={styles.detailLabel}>Checked In</Text>
              <Text style={styles.detailValue}>
                {new Date(ticket.checkedInAt).toLocaleString()}
              </Text>
            </View>
          </View>
        )}
      </View>

      <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
        <Text style={styles.backButtonText}>Back to Tickets</Text>
      </TouchableOpacity>
    </ScrollView>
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
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#333",
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
    textTransform: "capitalize",
  },
  qrSection: {
    backgroundColor: "#fff",
    padding: 20,
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  qrWrapper: {
    padding: 15,
    backgroundColor: "#fff",
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    marginBottom: 10,
  },
  qrHint: {
    color: "#666",
    fontSize: 12,
    textAlign: "center",
  },
  detailsSection: {
    backgroundColor: "#fff",
    padding: 20,
    marginTop: 10,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 15,
  },
  detailRow: {
    flexDirection: "row",
    marginBottom: 15,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  detailContent: {
    flex: 1,
    marginLeft: 12,
  },
  detailLabel: {
    fontSize: 12,
    color: "#999",
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 16,
    color: "#333",
    fontWeight: "500",
  },
  detailSubValue: {
    fontSize: 14,
    color: "#666",
    marginTop: 2,
  },
  backButton: {
    backgroundColor: "#6200ee",
    margin: 20,
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
  },
  backButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
});
