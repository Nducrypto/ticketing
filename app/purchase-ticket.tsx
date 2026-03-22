// app/(tabs)/purchase-ticket.tsx
import { useUser } from "@/hooks/useUser";
import { ticketService } from "@/services/tickets";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export default function PurchaseTicketScreen() {
  const { eventId, eventName, eventDate, eventPrice } = useLocalSearchParams();
  const { currentUser } = useUser();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [quantity, setQuantity] = useState(1);

  const handlePurchase = async () => {
    if (!currentUser) {
      Alert.alert("Error", "Please login to purchase tickets");
      return;
    }

    setLoading(true);
    try {
      const result = await ticketService.createTicket({
        userId: currentUser.$id,
        eventId: eventId as string,
        eventName: eventName as string,
        eventDate: eventDate as string,
        attendeeName: currentUser.name,
        attendeeEmail: currentUser.email,
        quantity,
        price: 3000,
      });

      if (result.success) {
        Alert.alert("Success", "Ticket purchased successfully!", [
          {
            text: "View Ticket",
            onPress: () => router.push("/(tabs)/my-tickets"),
          },
        ]);
      } else {
        Alert.alert("Error", "Failed to purchase ticket");
      }
    } catch (error) {
      Alert.alert("Error", "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.eventCard}>
        <Text style={styles.eventName}>{eventName}</Text>
        <Text style={styles.eventDate}>
          {new Date(eventDate as string).toLocaleDateString()}
        </Text>
        <Text style={styles.eventPrice}>${eventPrice} per ticket</Text>
      </View>

      <View style={styles.quantitySection}>
        <Text style={styles.sectionTitle}>Quantity</Text>
        <View style={styles.quantityControls}>
          <TouchableOpacity
            style={styles.quantityButton}
            onPress={() => setQuantity(Math.max(1, quantity - 1))}
          >
            <Ionicons name="remove" size={20} color="#6200ee" />
          </TouchableOpacity>

          <Text style={styles.quantity}>{quantity}</Text>

          <TouchableOpacity
            style={styles.quantityButton}
            onPress={() => setQuantity(quantity + 1)}
          >
            <Ionicons name="add" size={20} color="#6200ee" />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.totalSection}>
        <Text style={styles.totalLabel}>Total:</Text>
        <Text style={styles.totalPrice}>
          ${(parseFloat(eventPrice as string) * quantity).toFixed(2)}
        </Text>
      </View>

      <TouchableOpacity
        style={[styles.purchaseButton, loading && styles.disabledButton]}
        onPress={handlePurchase}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.purchaseButtonText}>Purchase Ticket</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
    padding: 20,
  },
  eventCard: {
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  eventName: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 8,
  },
  eventDate: {
    fontSize: 16,
    color: "#666",
    marginBottom: 8,
  },
  eventPrice: {
    fontSize: 18,
    color: "#6200ee",
    fontWeight: "bold",
  },
  quantitySection: {
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
    marginBottom: 15,
  },
  quantityControls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  quantityButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#f0f0f0",
    justifyContent: "center",
    alignItems: "center",
  },
  quantity: {
    fontSize: 20,
    fontWeight: "bold",
    marginHorizontal: 20,
    color: "#333",
  },
  totalSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
  },
  totalPrice: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#6200ee",
  },
  purchaseButton: {
    backgroundColor: "#6200ee",
    padding: 18,
    borderRadius: 12,
    alignItems: "center",
  },
  disabledButton: {
    backgroundColor: "#b39ddb",
  },
  purchaseButtonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
});
