// app/create-event.tsx
import { useUser } from "@/hooks/useUser";
import { eventService } from "@/services/eventService";
import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

const categories = [
  "Concert",
  "Conference",
  "Workshop",
  "Seminar",
  "Festival",
  "Sports",
  "Theater",
  "Comedy",
  "Art Exhibition",
  "Networking",
  "Other",
];

const cities = [
  "New York",
  "Los Angeles",
  "Chicago",
  "Houston",
  "Phoenix",
  "Philadelphia",
  "San Antonio",
  "San Diego",
  "Dallas",
  "San Jose",
  "Austin",
  "Jacksonville",
  "Fort Worth",
  "Columbus",
  "Charlotte",
  "San Francisco",
  "Indianapolis",
  "Seattle",
  "Denver",
  "Washington DC",
  "Boston",
  "El Paso",
  "Nashville",
  "Detroit",
  "Memphis",
  "Portland",
  "Oklahoma City",
  "Las Vegas",
  "Louisville",
  "Baltimore",
];

export default function CreateEventScreen() {
  const { currentUser } = useUser();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [showCityPicker, setShowCityPicker] = useState(false);
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [image, setImage] = useState<string | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    date: new Date(),
    time: new Date(),
    venue: "",
    address: "",
    city: "",
    category: "",
    totalTickets: "",
    price: "",
  });

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.8,
    });

    if (!result.canceled) {
      setImage(result.assets[0].uri);
    }
  };

  const handleDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(Platform.OS === "ios");
    if (selectedDate) {
      setFormData({ ...formData, date: selectedDate });
    }
  };

  const handleTimeChange = (event: any, selectedTime?: Date) => {
    setShowTimePicker(Platform.OS === "ios");
    if (selectedTime) {
      setFormData({ ...formData, time: selectedTime });
    }
  };

  const validateForm = () => {
    if (!formData.title.trim()) {
      Alert.alert("Error", "Please enter event title");
      return false;
    }
    if (!formData.description.trim()) {
      Alert.alert("Error", "Please enter event description");
      return false;
    }
    if (!formData.venue.trim()) {
      Alert.alert("Error", "Please enter venue");
      return false;
    }
    if (!formData.address.trim()) {
      Alert.alert("Error", "Please enter address");
      return false;
    }
    if (!formData.city) {
      Alert.alert("Error", "Please select city");
      return false;
    }
    if (!formData.category) {
      Alert.alert("Error", "Please select category");
      return false;
    }
    if (!formData.totalTickets || parseInt(formData.totalTickets) <= 0) {
      Alert.alert("Error", "Please enter valid number of tickets");
      return false;
    }
    if (!formData.price || parseFloat(formData.price) < 0) {
      Alert.alert("Error", "Please enter valid price");
      return false;
    }
    return true;
  };

  const handleCreateEvent = async () => {
    if (!validateForm()) return;
    if (!currentUser) {
      Alert.alert("Error", "You must be logged in to create an event");
      return;
    }

    setLoading(true);
    try {
      // Upload image if selected
      let imageUrl = "";
      if (image) {
        const uploadResult = await eventService.uploadEventImage(image);
        if (uploadResult.success) {
          imageUrl = uploadResult.fileUrl?.toString() || "";
        }
      }

      // Create event
      const result: any = await eventService.createEvent({
        title: formData.title,
        description: formData.description,
        date: formData.date.toISOString(),
        time: formData.time.toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }),
        venue: formData.venue,
        address: formData.address,
        city: formData.city,
        category: formData.category,
        totalTickets: parseInt(formData.totalTickets),
        price: parseFloat(formData.price),
        organizerId: currentUser.$id,
        image: imageUrl,
      });

      if (result?.success) {
        Alert.alert("Success", "Event created successfully!", [
          {
            text: "View Event",
            onPress: () => router.push(`/(event)/${result?.event.$id}`),
          },
          {
            text: "Create Another",
            onPress: () => {
              setFormData({
                title: "",
                description: "",
                date: new Date(),
                time: new Date(),
                venue: "",
                address: "",
                city: "",
                category: "",
                totalTickets: "",
                price: "",
              });
              setImage(null);
            },
          },
        ]);
      } else {
        Alert.alert("Error", "Failed to create event");
      }
    } catch (error) {
      console.error("Create event error:", error);
      Alert.alert("Error", "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  // Custom Picker Modal for City
  const CityPickerModal = () => (
    <Modal visible={showCityPicker} transparent={true} animationType="slide">
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select City</Text>
            <TouchableOpacity onPress={() => setShowCityPicker(false)}>
              <Ionicons name="close" size={24} color="#333" />
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.modalList}>
            {cities.map((city) => (
              <TouchableOpacity
                key={city}
                style={[
                  styles.modalItem,
                  formData.city === city && styles.modalItemSelected,
                ]}
                onPress={() => {
                  setFormData({ ...formData, city });
                  setShowCityPicker(false);
                }}
              >
                <Text
                  style={[
                    styles.modalItemText,
                    formData.city === city && styles.modalItemTextSelected,
                  ]}
                >
                  {city}
                </Text>
                {formData.city === city && (
                  <Ionicons name="checkmark" size={20} color="#6200ee" />
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );

  // Custom Picker Modal for Category
  const CategoryPickerModal = () => (
    <Modal
      visible={showCategoryPicker}
      transparent={true}
      animationType="slide"
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Category</Text>
            <TouchableOpacity onPress={() => setShowCategoryPicker(false)}>
              <Ionicons name="close" size={24} color="#333" />
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.modalList}>
            {categories.map((category) => (
              <TouchableOpacity
                key={category}
                style={[
                  styles.modalItem,
                  formData.category === category && styles.modalItemSelected,
                ]}
                onPress={() => {
                  setFormData({ ...formData, category });
                  setShowCategoryPicker(false);
                }}
              >
                <Text
                  style={[
                    styles.modalItemText,
                    formData.category === category &&
                      styles.modalItemTextSelected,
                  ]}
                >
                  {category}
                </Text>
                {formData.category === category && (
                  <Ionicons name="checkmark" size={20} color="#6200ee" />
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.form}>
        {/* Image Picker */}
        <TouchableOpacity style={styles.imagePicker} onPress={pickImage}>
          {image ? (
            <Image source={{ uri: image }} style={styles.pickedImage} />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Ionicons name="camera" size={40} color="#999" />
              <Text style={styles.imagePlaceholderText}>Add Event Image</Text>
            </View>
          )}
        </TouchableOpacity>

        {/* Title */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Event Title *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., Summer Music Festival 2024"
            value={formData.title}
            onChangeText={(text) => setFormData({ ...formData, title: text })}
          />
        </View>

        {/* Description */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Description *</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Describe your event..."
            value={formData.description}
            onChangeText={(text) =>
              setFormData({ ...formData, description: text })
            }
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </View>

        {/* Date and Time */}
        <View style={styles.row}>
          <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
            <Text style={styles.label}>Date *</Text>
            <TouchableOpacity
              style={styles.datePickerButton}
              onPress={() => setShowDatePicker(true)}
            >
              <Text>{formData.date.toLocaleDateString()}</Text>
            </TouchableOpacity>
            {showDatePicker && (
              <DateTimePicker
                value={formData.date}
                mode="date"
                display="default"
                onChange={handleDateChange}
                minimumDate={new Date()}
              />
            )}
          </View>

          <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
            <Text style={styles.label}>Time *</Text>
            <TouchableOpacity
              style={styles.datePickerButton}
              onPress={() => setShowTimePicker(true)}
            >
              <Text>
                {formData.time.toLocaleTimeString("en-US", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </Text>
            </TouchableOpacity>
            {showTimePicker && (
              <DateTimePicker
                value={formData.time}
                mode="time"
                display="default"
                onChange={handleTimeChange}
              />
            )}
          </View>
        </View>

        {/* Venue */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Venue *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., Madison Square Garden"
            value={formData.venue}
            onChangeText={(text) => setFormData({ ...formData, venue: text })}
          />
        </View>

        {/* Address */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Address *</Text>
          <TextInput
            style={styles.input}
            placeholder="Full address"
            value={formData.address}
            onChangeText={(text) => setFormData({ ...formData, address: text })}
          />
        </View>

        {/* City Selector */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>City *</Text>
          <TouchableOpacity
            style={styles.selectorButton}
            onPress={() => setShowCityPicker(true)}
          >
            <Text
              style={
                formData.city ? styles.selectorText : styles.selectorPlaceholder
              }
            >
              {formData.city || "Select a city"}
            </Text>
            <Ionicons name="chevron-down" size={20} color="#666" />
          </TouchableOpacity>
        </View>

        {/* Category Selector */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Category *</Text>
          <TouchableOpacity
            style={styles.selectorButton}
            onPress={() => setShowCategoryPicker(true)}
          >
            <Text
              style={
                formData.category
                  ? styles.selectorText
                  : styles.selectorPlaceholder
              }
            >
              {formData.category || "Select a category"}
            </Text>
            <Ionicons name="chevron-down" size={20} color="#666" />
          </TouchableOpacity>
        </View>

        {/* Tickets and Price */}
        <View style={styles.row}>
          <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
            <Text style={styles.label}>Total Tickets *</Text>
            <TextInput
              style={styles.input}
              placeholder="100"
              value={formData.totalTickets}
              onChangeText={(text) =>
                setFormData({ ...formData, totalTickets: text })
              }
              keyboardType="numeric"
            />
          </View>

          <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
            <Text style={styles.label}>Price ($) *</Text>
            <TextInput
              style={styles.input}
              placeholder="25.00"
              value={formData.price}
              onChangeText={(text) => setFormData({ ...formData, price: text })}
              keyboardType="decimal-pad"
            />
          </View>
        </View>

        {/* Create Button */}
        <TouchableOpacity
          style={[styles.createButton, loading && styles.disabledButton]}
          onPress={handleCreateEvent}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons name="add-circle-outline" size={20} color="#fff" />
              <Text style={styles.createButtonText}>Create Event</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Picker Modals */}
      <CityPickerModal />
      <CategoryPickerModal />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  form: {
    padding: 16,
  },
  imagePicker: {
    width: "100%",
    height: 200,
    borderRadius: 12,
    overflow: "hidden",
    marginBottom: 20,
    backgroundColor: "#fff",
  },
  pickedImage: {
    width: "100%",
    height: "100%",
  },
  imagePlaceholder: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f0f0f0",
    borderWidth: 2,
    borderColor: "#ddd",
    borderStyle: "dashed",
    borderRadius: 12,
  },
  imagePlaceholderText: {
    marginTop: 8,
    color: "#999",
    fontSize: 14,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333",
    marginBottom: 6,
  },
  input: {
    backgroundColor: "#fff",
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: "top",
  },
  row: {
    flexDirection: "row",
    marginBottom: 8,
  },
  datePickerButton: {
    backgroundColor: "#fff",
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  selectorButton: {
    backgroundColor: "#fff",
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: "#ddd",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  selectorText: {
    fontSize: 14,
    color: "#333",
  },
  selectorPlaceholder: {
    fontSize: 14,
    color: "#999",
  },
  createButton: {
    backgroundColor: "#6200ee",
    flexDirection: "row",
    padding: 16,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 20,
    marginBottom: 30,
  },
  disabledButton: {
    backgroundColor: "#b39ddb",
  },
  createButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
    marginLeft: 8,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: "80%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  modalList: {
    padding: 16,
  },
  modalItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  modalItemSelected: {
    backgroundColor: "#f0e6ff",
  },
  modalItemText: {
    fontSize: 16,
    color: "#333",
  },
  modalItemTextSelected: {
    color: "#6200ee",
    fontWeight: "600",
  },
});
