// app/event/[id].tsx
import { useUser } from "@/hooks/useUser";
import { eventService } from "@/services/eventService";
import { ticketService } from "@/services/tickets";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export default function EventDetailsScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { currentUser } = useUser();
  const [event, setEvent] = useState<any>(null);

  const [loading, setLoading] = useState(false);
  const [purchasing, setPurchasing] = useState(false);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    fetchEvent();
    const unsubscribe = eventService.subscribeToEvent(
      id as string,
      (updatedEvent) => {
        setEvent(updatedEvent);
      },
    );

    // Cleanup: Stop listening when user leaves the screen
    return () => {
      unsubscribe();
    };
  }, [id]);

  const fetchEvent = async () => {
    const result = await eventService.getEventById(id as string);
    if (result.success) {
      setEvent(result.event);
    } else {
      Alert.alert("Error", "Event not found");
      router.back();
    }
    setLoading(false);
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Check out this event: ${event.title}\n\n${event.description}\n\nDate: ${new Date(event.date).toLocaleDateString()}\nVenue: ${event.venue}, ${event.city}\nPrice: $${event.price}`,
        title: event.title,
      });
    } catch (error) {}
  };

  const handlePurchase = async () => {
    if (!currentUser) {
      Alert.alert("Login Required", "Please login to purchase tickets", [
        { text: "Cancel", style: "cancel" },
        { text: "Login", onPress: () => router.push("/login") },
      ]);
      return;
    }

    if (quantity > event.availableTickets) {
      Alert.alert("Error", "Not enough tickets available");
      return;
    }

    Alert.alert(
      "Confirm Purchase",
      `Buy ${quantity} ticket(s) for $${(event.price * quantity).toFixed(2)}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Buy Now",
          onPress: async () => {
            setPurchasing(true);
            try {
              const result = await ticketService.createTicket(
                {
                  userId: currentUser.$id,
                  eventId: event.$id,
                  eventName: event.title,
                  eventDate: event.date,
                  attendeeName: currentUser.name,
                  attendeeEmail: currentUser.email,
                  quantity,
                  totalPrice: event.price * quantity,
                },
                event.totalTickets,
              );

              if (result.success) {
                Alert.alert("Success", "Tickets purchased successfully!", [
                  {
                    text: "View Tickets",
                    onPress: () => router.push("/(tabs)/my-tickets"),
                  },
                ]);
              } else {
                Alert.alert("Error", "failed to buy ticket");
                // Alert.alert("Error", "Failed to purchase tickets");
              }
            } catch (error) {
              Alert.alert("Error", "Something went wrong");
            } finally {
              setPurchasing(false);
            }
          },
        },
      ],
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6200ee" />
      </View>
    );
  }

  if (!event) {
    return (
      <View style={styles.errorContainer}>
        <Text>Event not found</Text>
      </View>
    );
  }

  //   const isOrganizer = currentUser?.$id === event.organizerId;
  const isOrganizer = currentUser?.$id === event.organizerId;

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header Image */}
      <View style={styles.imageContainer}>
        <Image
          source={{
            uri:
              event.image || "https://via.placeholder.com/400x300?text=Event",
          }}
          style={styles.eventImage}
        />

        <TouchableOpacity style={styles.shareButton} onPress={handleShare}>
          <Ionicons name="share-outline" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Event Details */}
      <View style={styles.content}>
        {/* Title and Category */}
        <View style={styles.header}>
          <Text style={styles.title}>{event.title}</Text>
          <View style={styles.categoryBadge}>
            <Text style={styles.categoryText}>{event.category}</Text>
          </View>
        </View>

        {/* Quick Info */}
        <View style={styles.quickInfo}>
          <View style={styles.infoItem}>
            <Ionicons name="calendar" size={20} color="#6200ee" />
            <Text style={styles.infoText}>
              {new Date(event.date).toLocaleDateString("en-US", {
                weekday: "short",
                month: "short",
                day: "numeric",
              })}
            </Text>
          </View>

          <View style={styles.infoItem}>
            <Ionicons name="time" size={20} color="#6200ee" />
            <Text style={styles.infoText}>{event.time}</Text>
          </View>

          <View style={styles.infoItem}>
            <Ionicons name="location" size={20} color="#6200ee" />
            <Text style={styles.infoText}>{event.city}</Text>
          </View>
        </View>

        {/* Description */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About Event</Text>
          <Text style={styles.description}>{event.description}</Text>
        </View>

        {/* Venue Details */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Venue</Text>
          <Text style={styles.venueName}>{event.venue}</Text>
          <Text style={styles.address}>{event.address}</Text>
          <Text style={styles.city}>{event.city}</Text>
        </View>

        {/* Ticket Info */}
        <View style={styles.ticketSection}>
          <View style={styles.ticketHeader}>
            <Text style={styles.sectionTitle}>Tickets</Text>
            <View style={styles.availabilityBadge}>
              <Text style={styles.availabilityText}>
                {event.availableTickets} / {event.totalTickets} available
              </Text>
            </View>
          </View>

          <View style={styles.priceContainer}>
            <Text style={styles.priceLabel}>Price per ticket</Text>
            <Text style={styles.price}>${event.price}</Text>
          </View>

          {!isOrganizer && event.availableTickets > 0 && (
            <>
              {/* Quantity Selector */}
              <View style={styles.quantityContainer}>
                <Text style={styles.quantityLabel}>Quantity</Text>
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
                    onPress={() =>
                      setQuantity(
                        Math.min(event.availableTickets, quantity + 1),
                      )
                    }
                  >
                    <Ionicons name="add" size={20} color="#6200ee" />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Total */}
              <View style={styles.totalContainer}>
                <Text style={styles.totalLabel}>Total</Text>
                <Text style={styles.totalPrice}>
                  ${(event.price * quantity).toFixed(2)}
                </Text>
              </View>

              {/* Purchase Button */}
              <TouchableOpacity
                style={[
                  styles.purchaseButton,
                  purchasing && styles.disabledButton,
                ]}
                onPress={handlePurchase}
                disabled={purchasing}
              >
                {purchasing ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Ionicons name="card" size={20} color="#fff" />
                    <Text style={styles.purchaseButtonText}>
                      Purchase Tickets
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </>
          )}
          {/* check in button  */}

          <TouchableOpacity
            style={[
              styles.purchaseButton,
              purchasing && styles.disabledButton,
              { marginTop: 20 },
            ]}
            onPress={() =>
              router.push({
                pathname: "/event-checkin",
                params: { eventId: event.$id, eventName: event.title },
              })
            }
            disabled={purchasing}
          >
            <Ionicons name="card" size={20} color="#fff" />
            <Text style={styles.purchaseButtonText}>Checkings</Text>
          </TouchableOpacity>
          {event.availableTickets === 0 && (
            <View style={styles.soldOutContainer}>
              <Ionicons name="alert-circle" size={40} color="#F44336" />
              <Text style={styles.soldOutText}>Sold Out</Text>
            </View>
          )}

          {isOrganizer && (
            <View style={styles.organizerActions}>
              <TouchableOpacity
                style={styles.editButton}
                onPress={() => router.push(`/edit-event/${event.$id}`)}
              >
                <Ionicons name="create" size={20} color="#fff" />
                <Text style={styles.editButtonText}>Edit Event</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.statsButton}
                onPress={() => router.push(`/event-stats/${event.$id}`)}
              >
                <Ionicons name="stats-chart" size={20} color="#fff" />
                <Text style={styles.statsButtonText}>View Stats</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Organizer Info */}
        <View style={styles.organizerSection}>
          <Ionicons name="person-circle" size={40} color="#6200ee" />
          <View style={styles.organizerInfo}>
            <Text style={styles.organizerLabel}>Organized by</Text>
            <Text style={styles.organizerName}>Event Organizer</Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  imageContainer: {
    position: "relative",
    height: 200,
  },
  eventImage: {
    width: "100%",
    height: "100%",
  },

  shareButton: {
    position: "absolute",
    top: 50,
    right: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    padding: 20,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  title: {
    flex: 1,
    fontSize: 24,
    fontWeight: "bold",
    color: "#333",
    marginRight: 12,
  },
  categoryBadge: {
    backgroundColor: "#f0e6ff",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  categoryText: {
    color: "#6200ee",
    fontSize: 12,
    fontWeight: "600",
  },
  quickInfo: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "#f8f8f8",
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  infoItem: {
    alignItems: "center",
  },
  infoText: {
    marginTop: 4,
    fontSize: 12,
    color: "#666",
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    color: "#666",
    lineHeight: 22,
  },
  venueName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 4,
  },
  address: {
    fontSize: 14,
    color: "#666",
    marginBottom: 2,
  },
  city: {
    fontSize: 14,
    color: "#666",
  },
  ticketSection: {
    backgroundColor: "#f8f8f8",
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
  },
  ticketHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  availabilityBadge: {
    backgroundColor: "#E8F5E9",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  availabilityText: {
    fontSize: 12,
    color: "#4CAF50",
    fontWeight: "600",
  },
  priceContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  priceLabel: {
    fontSize: 14,
    color: "#666",
  },
  price: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#6200ee",
  },
  quantityContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  quantityLabel: {
    fontSize: 14,
    color: "#666",
  },
  quantityControls: {
    flexDirection: "row",
    alignItems: "center",
  },
  quantityButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#6200ee",
  },
  quantity: {
    fontSize: 16,
    fontWeight: "bold",
    marginHorizontal: 16,
    color: "#333",
  },
  totalContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#e0e0e0",
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
  },
  totalPrice: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#6200ee",
  },
  purchaseButton: {
    backgroundColor: "#6200ee",
    flexDirection: "row",
    padding: 16,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  disabledButton: {
    backgroundColor: "#b39ddb",
  },
  purchaseButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
    marginLeft: 8,
  },
  soldOutContainer: {
    alignItems: "center",
    padding: 20,
  },
  soldOutText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#F44336",
    marginTop: 8,
  },
  organizerActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 16,
  },
  editButton: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: "#FF9800",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
  },
  editButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
    marginLeft: 6,
  },
  statsButton: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: "#4CAF50",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },
  statsButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
    marginLeft: 6,
  },
  organizerSection: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
  },
  organizerInfo: {
    marginLeft: 12,
  },
  organizerLabel: {
    fontSize: 12,
    color: "#999",
  },
  organizerName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
  },
});
