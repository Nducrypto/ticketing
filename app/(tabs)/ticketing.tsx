import Banner from "@/components/ui/Banner";
import { useUser } from "@/hooks/useUser";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export default function Ticketing() {
  const [activeNav, setActiveNav] = useState(0);
  const navigate = useRouter();

  const initialData = [
    {
      time: "9:00Am",
      title: "Opening Keynote - Dr. Akin Ogunlade",
      location: "Main Hall",
    },
    {
      time: "10:30Am",
      title: "Housing Finance Panel",
      location: "Room A",
    },
    {
      time: "10:30Am",
      title: "Launch Break & Networking",
      location: "Dining Pavilion",
    },
    {
      time: "2:30Pm",
      title: "PropTech Innovation Showcase",
      location: "Exhibition Hall",
    },
    {
      time: "2:30Pm",
      title: "Network Session",
      location: "",
    },
  ];

  const [data, setData] = useState(initialData.slice(0, 10)); // Start with 10 items
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const { currentUser } = useUser();

  const fetchMoreData = (nextPage: any) => {
    return new Promise((resolve) => {
      setTimeout(() => {
        const startIndex = (nextPage - 1) * 10;
        const endIndex = startIndex + 10;
        const newItems = initialData.slice(startIndex, endIndex);
        resolve(newItems);
      }, 1500);
    });
  };

  const loadMoreData = async () => {
    // Prevent multiple calls
    if (loading || !hasMore) {
      return;
    }

    setLoading(true);

    try {
      const newData: any = await fetchMoreData(page + 1);

      if (newData.length > 0) {
        setData((prevData) => [...prevData, ...newData]);
        setPage((prevPage) => prevPage + 1);
      } else {
        setHasMore(false);
      }
    } catch (error) {
      Alert.alert("Error", "Failed to load more events");
    } finally {
      setLoading(false);
    }
  };

  // Pull to refresh
  const handleRefresh = async () => {
    setRefreshing(true);
    setPage(1);
    setHasMore(true);

    const freshData: any = await fetchMoreData(1);
    setData(freshData);

    setRefreshing(false);
  };

  if (!currentUser) {
    return (
      <View style={{ marginTop: 200 }}>
        <Text>You dont have an account</Text>
        <Text
          onPress={() => navigate.replace("/(auth)/register")}
          style={{ color: "red" }}
        >
          Register to continue
        </Text>
      </View>
    );
  }
  if (currentUser && currentUser?.emailVerifation) {
    return (
      <View style={{ marginTop: 200 }}>
        <Text>Verify your email to proceed</Text>
        <Text
          onPress={() => navigate.replace("/(auth)/verify-email")}
          style={{ color: "red" }}
        >
          Click here to verify
        </Text>
      </View>
    );
  }
  const navItem = ["Hub", "My Pass", "Network", "Utility"];

  const renderScheduleItem = ({ item, index }: any) => (
    <View style={styles.scheduleItem}>
      <Text>icon</Text>
      <View>
        <Text style={styles.timeText}>{item.time}</Text>
        <View style={styles.eventDetails}>
          <Text style={styles.eventTitle}>{item.title}</Text>
          {item.location ? (
            <View style={styles.locationContainer}>
              <Text style={styles.locationText}>{item.location}</Text>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
  const renderFooter = () => {
    if (!loading) return null;

    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="large" color="#0066CC" />
        <Text style={styles.footerText}>Loading more events...</Text>
      </View>
    );
  };
  return (
    <View style={styles.container}>
      <View style={styles.headerContainer}>
        <View style={styles.aihsSection}>
          <Banner />
          <View style={styles.upcomingBadge}>
            <Text>icon</Text>
          </View>
        </View>

        <View style={styles.aihsSection}>
          <Text style={styles.aihsTitle}>AIHS 2026</Text>
          <View style={styles.upcomingBadge}>
            <Text style={styles.upcomingText}>• Upcoming</Text>
          </View>
        </View>

        {/* Navigation */}
        <View style={{ marginTop: 20 }}>
          <View style={styles.navigation}>
            {navItem.map((item, index) => (
              <TouchableOpacity
                onPress={() => setActiveNav(index)}
                style={[
                  styles.navItem,
                  activeNav === index && styles.navItemActive,
                ]}
                key={index}
              >
                <Text style={[styles.text]}>{item}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Divider */}
        <View style={styles.divider} />

        {/* Event Schedule Section */}
        <View style={styles.scheduleHeader}>
          <Text style={styles.scheduleTitle}>Event Schedule</Text>
          <Text style={styles.previewText}>Preview</Text>
        </View>

        {/* Day Header */}
        <View style={styles.dayHeader}>
          <View style={styles.dayDot} />
          <Text style={styles.dayText}>Day 1 - March 15, 2026</Text>
        </View>
      </View>

      {/* Scrollable Data Section */}
      <FlatList
        data={data}
        renderItem={renderScheduleItem}
        keyExtractor={(item, index) => index.toString()}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.flatListContent}
        maxToRenderPerBatch={6}
        initialNumToRender={6}
        windowSize={5}
        removeClippedSubviews={true}
        onEndReachedThreshold={0.5}
        onEndReached={loadMoreData}
        refreshing={refreshing}
        onRefresh={handleRefresh}
        ListFooterComponent={renderFooter}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    marginTop: 50,
    paddingHorizontal: 20,
  },
  headerContainer: {
    backgroundColor: "#FFFFFF",
  },
  flatListContent: {
    paddingTop: 0,
    paddingBottom: 20,
  },
  aihsSection: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    justifyContent: "space-between",
  },
  aihsTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000000",
    marginRight: 12,
  },
  upcomingBadge: {
    backgroundColor: "#F0F0F0",
    paddingVertical: 6,
    borderRadius: 20,
  },
  upcomingText: {
    fontSize: 12,
    color: "#666666",
    fontWeight: "500",
    backgroundColor: "orange",
    textAlign: "center",
    borderRadius: 6,
    paddingVertical: 5,
    paddingLeft: 6,
    paddingRight: 20,
  },
  navigation: {
    flexDirection: "row",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
    justifyContent: "center",
    backgroundColor: "lightgrey",
    borderRadius: 8,
    gap: 10,
    alignItems: "center",
  },
  navItem: {
    fontSize: 14,
    color: "black",
    fontWeight: "300",
    width: 80,
  },
  text: {
    fontSize: 14,
    color: "black",
    fontWeight: "300",
    padding: 2,
    textAlign: "center",
  },
  navItemActive: {
    backgroundColor: "white",
    paddingVertical: 5,
    borderRadius: 5,
  },
  divider: {
    height: 8,
    backgroundColor: "#F5F5F5",
    marginVertical: 8,
  },
  scheduleHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 16,
  },
  scheduleTitle: {
    fontSize: 19,
    fontWeight: "600",
    color: "#000000",
  },
  previewText: {
    fontSize: 14,
    color: "black",
    fontWeight: "300",
    backgroundColor: "lightgray",
    textAlign: "center",
    paddingHorizontal: 20,
    borderRadius: 6,
    paddingVertical: 3,
  },
  dayHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    backgroundColor: "#F8F8F8",
    marginBottom: 16,
  },
  dayDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#0066CC",
    marginRight: 8,
  },
  dayText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333333",
  },
  scheduleItem: {
    flexDirection: "row",
    marginBottom: 24,
    gap: 20,
  },
  timeText: {
    width: 80,
    fontSize: 15,
    fontWeight: "600",
    color: "red",
  },
  eventDetails: {
    flex: 1,
  },
  eventTitle: {
    fontSize: 16,
    fontWeight: "500",
    color: "#000000",
    marginBottom: 4,
    lineHeight: 22,
  },
  locationContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  locationText: {
    fontSize: 14,
    color: "#888888",
    fontWeight: "400",
  },
  footerLoader: {
    paddingVertical: 20,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 10,
  },
  footerText: {
    fontSize: 14,
    color: "#666666",
  },
  footerContainer: {
    paddingBottom: 20,
  },
});
