import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Banner from "./Banner";

const DUMMY_CATEGORIES = [
  {
    id: "1",
    title: "Loans",
    icon: "cash-outline",
    description: "Quick personal loans",
    route: "/test/loan",
    color: "#4CAF50",
  },
  {
    id: "2",
    title: "Airtime",
    icon: "call-outline",
    description: "Buy airtime for any network",
    route: "/airtime",
    color: "#2196F3",
  },
  {
    id: "3",
    title: "Data Bundle",
    icon: "wifi-outline",
    description: "Internet data plans",
    route: "/data",
    color: "#9C27B0",
  },
  {
    id: "4",
    title: "Bill Payment",
    icon: "document-text-outline",
    description: "Pay your bills easily",
    route: "/bills",
    color: "#FF9800",
  },
  {
    id: "5",
    title: "Savings",
    icon: "save-outline",
    description: "Save for the future",
    route: "/savings",
    color: "#E91E63",
  },
];

export default function CategoriesHome() {
  const router = useRouter();

  const handleCategoryPress = (category: any) => {
    // Navigate to the specific category screen
    router.push(category.route);
  };

  const renderCategoryItem = ({ item }: any) => (
    <TouchableOpacity
      style={[styles.categoryItem, { backgroundColor: item.color + "15" }]} // Adding transparency to color
      onPress={() => handleCategoryPress(item)}
      activeOpacity={0.7}
    >
      <View style={[styles.iconContainer, { backgroundColor: item.color }]}>
        <Ionicons name={item.icon} size={30} color="#fff" />
      </View>
      <View style={styles.categoryInfo}>
        <Text style={styles.categoryTitle}>{item.title}</Text>
        <Text style={styles.categoryDescription}>{item.description}</Text>
      </View>
      <Ionicons name="chevron-forward" size={24} color={item.color} />
    </TouchableOpacity>
  );

  return (
    <>
      <View
        style={{
          justifyContent: "space-between",
          flexDirection: "row",
          paddingHorizontal: 20,
          alignItems: "center",
        }}
      >
        <Banner />
        <Text>noti</Text>
      </View>
      <View
        style={{
          alignItems: "center",
        }}
      >
        <View
          style={{
            flexDirection: "row",
            justifyContent: "center",
            alignItems: "center",
            gap: 50,
            backgroundColor: "red",
          }}
        >
          <Text>utility</Text>
          <Text>Network</Text>
          <Text>Live</Text>
        </View>
      </View>
      <FlatList
        data={DUMMY_CATEGORIES}
        renderItem={renderCategoryItem}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContainer}
      />
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "bold",
    marginTop: 20,
    marginHorizontal: 20,
    color: "#333",
  },
  headerSubtitle: {
    fontSize: 16,
    marginHorizontal: 20,
    marginBottom: 20,
    color: "#666",
  },
  listContainer: {
    padding: 20,
  },
  categoryItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 15,
    borderRadius: 12,
    marginBottom: 12,
    backgroundColor: "#fff",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
  },
  categoryInfo: {
    flex: 1,
  },
  categoryTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
    marginBottom: 4,
  },
  categoryDescription: {
    fontSize: 14,
    color: "#666",
  },
});
