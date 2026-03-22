import { getDatabase } from "@/config/sqliteDatabase";
import { outboxService } from "@/services/outboxService";
import NetInfo from "@react-native-community/netinfo";
import { useEffect, useRef } from "react";
import { AppState, AppStateStatus } from "react-native";

export const useSyncManager = () => {
  const syncInProgress = useRef(false);

  const syncData = async () => {
    if (syncInProgress.current) return;

    syncInProgress.current = true;
    try {
      const db = await getDatabase();
      await outboxService.syncOutbox(db);
      console.log("✅ Sync completed");
    } catch (error) {
      console.error("Sync failed:", error);
    } finally {
      syncInProgress.current = false;
    }
  };

  useEffect(() => {
    // Initial sync when component mounts
    syncData();

    // Listen for network changes
    const unsubscribeNetInfo = NetInfo.addEventListener((state) => {
      if (state.isConnected) {
        console.log("📡 Network connected, syncing...");
        syncData();
      }
    });

    // Listen for app state changes
    const subscription = AppState.addEventListener(
      "change",
      (nextAppState: AppStateStatus) => {
        if (nextAppState === "active") {
          console.log("📱 App active, syncing...");
          syncData();
        }
      },
    );

    // Periodic sync every 2 minutes
    const interval = setInterval(
      () => {
        console.log("⏰ Periodic sync...");
        syncData();
      },
      2 * 60 * 1000,
    );

    return () => {
      unsubscribeNetInfo();
      subscription.remove();
      clearInterval(interval);
    };
  }, []);
};
