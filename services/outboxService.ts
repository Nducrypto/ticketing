import * as SQLite from "expo-sqlite";
import {
  databases,
  functions,
  ID,
  ExecutionMethod,
  DATABASE_ID,
  TICKETS_COLLECTION_ID,
} from "../config/appWrite";
import { getDatabase } from "@/config/sqliteDatabase";
import { functionId } from "@/constants/appwrite";

const sqliteDatabse: any = getDatabase();
let syncTimer: ReturnType<typeof setTimeout> | null = null;
const BATCH_SIZE = 50; // Max items per batch
const SYNC_INTERVAL = 30000; // 30 seconds (Time-based fallback)
export interface OutboxItem {
  id: string;
  ticket_id: string;
  checked_in_by: string;
  payload: string; // JSON string
  created_at: number;
  synced_at: number | null;
}

export const outboxService = {
  // Add check-in to outbox (when offline)
  async addToOutbox(
    db: SQLite.SQLiteDatabase,
    ticketId: string,
    checkedInBy: string,
    data: any,
  ) {
    const id = `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const payload = JSON.stringify({
      ticketId,
      checkedInBy,
      ...data,
      timestamp: new Date().toISOString(),
    });

    await db.runAsync(
      `INSERT INTO outbox (id, ticket_id, checked_in_by, payload, created_at, synced_at) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, ticketId, checkedInBy, payload, Date.now(), null],
    );

    // --- NEW LOGIC: Trigger sync automatically ---
    // const status = await this.getSyncStatus(db);

    // if (status.pending >= BATCH_SIZE) {
    //   console.log("🚀 Threshold reached! Syncing batch...");
    //   await this.offlineFirstsyncOutbox(db);
    // } else {
    //   this.startTimer(); // Ensure timer runs if not hitting threshold
    // }
    return id;
  },

  async processItem(item: OutboxItem): Promise<boolean> {
    try {
      const payload = JSON.parse(item.payload);
      const ticketDocId = payload.ticketId || item.ticket_id;

      if (!ticketDocId) {
        return false;
      }

      console.log("🔄 Processing outbox item:", {
        id: item.id,
        ticketDocId,
        timestamp: payload.timestamp,
      });
      const ticket = await databases.getDocument(
        DATABASE_ID,
        TICKETS_COLLECTION_ID,
        ticketDocId,
      );
      // Check if already checked in
      if (ticket.checkedIn) {
        return true; // Already processed
      }

      // Verify event match
      if (ticket.eventId !== payload.eventId) {
        return false; // Don't delete, needs manual review
      }

      // Verify still active
      if (ticket.status !== "active") {
        return false;
      }

      // Update ticket
      await databases.updateDocument(
        DATABASE_ID,
        TICKETS_COLLECTION_ID,
        ticketDocId,
        {
          checkedIn: true,
          checkedInAt: payload.timestamp,
          checkedInBy: payload.checkedInBy,
          status: "used",
        },
      );

      // Create check-in record
      await databases.createDocument(DATABASE_ID, "check-ins", ID.unique(), {
        ticketId: payload.ticketId,
        eventId: payload.eventId,
        userId: ticket.userId,
        checkedInBy: payload.checkedInBy,
        checkedInAt: payload.timestamp,
        method: "qr_scan",
      });

      return true;
    } catch (error) {
      return false;
    }
  },

  // Get pending items
  async getPendingItems(db: SQLite.SQLiteDatabase, limit: number = 10) {
    const items = await db.getAllAsync(
      `SELECT * FROM outbox 
       WHERE synced_at IS NULL 
       ORDER BY created_at ASC 
       LIMIT ?`,
      [limit],
    );
    return items as OutboxItem[];
  },

  // Mark item as synced (delete after successful sync)
  async markAsSynced(db: SQLite.SQLiteDatabase, itemId: string) {
    await db.runAsync(`DELETE FROM outbox WHERE id = ?`, [itemId]);
  },

  // Sync all pending items (your original function)
  async syncOutbox(db: SQLite.SQLiteDatabase) {
    const pending = await this.getPendingItems(db);
    if (pending.length === 0) {
      return;
    }
    for (const item of pending) {
      try {
        const success = await this.processItem(item);
        if (success) {
          await this.markAsSynced(db, item.id);
        } else {
          // Stop batch on first error to preserve order

          break;
        }
      } catch (error) {
        break; // Stop batch on error
      }
    }
  },

  startTimer() {
    if (syncTimer) return; // Timer already running

    syncTimer = setTimeout(async () => {
      console.log("⏱️ Time interval reached! Syncing remaining items...");
      await this.offlineFirstsyncOutbox(sqliteDatabse);
      syncTimer = null; // Reset timer after sync
    }, SYNC_INTERVAL);
  },
  // The Batch Sync Logic
  async offlineFirstsyncOutbox(
    db: SQLite.SQLiteDatabase,
  ): Promise<{ success: boolean; count: number; error?: any }> {
    if (syncTimer) {
      clearTimeout(syncTimer);
      syncTimer = null;
    }

    // Get 50 items that haven't been synced
    const pending = await db.getAllAsync(
      `SELECT * FROM outbox ORDER BY created_at ASC LIMIT ?`,
      [BATCH_SIZE],
    );

    if (pending.length === 0) return { success: true, count: 0 };

    try {
      const ticketsForServer = pending.map((item: any) => ({
        sqliteId: item.id,
        payload: JSON.parse(item.payload),
      }));

      const execution = await functions.createExecution(
        functionId.api,
        JSON.stringify({ action: "batchCheckIn", tickets: ticketsForServer }),
        false,
        "/ticket/verify",
        ExecutionMethod.POST,
        {
          "x-action": "batchCheckIn",
        },
      );

      const response = JSON.parse(execution.responseBody);

      if (response.success && response.processedIds.length > 0) {
        // Delete only what was actually saved on server
        const placeholders = response.processedIds.map(() => "?").join(",");
        await db.runAsync(
          `DELETE FROM outbox WHERE id IN (${placeholders})`,
          response.processedIds,
        );

        // --- NEW LOGIC: Transactional Delete, i intwnd to use this ---
        // await db.withTransactionAsync(async () => {
        //    for (const id of response.processedIds) {
        //      await db.runAsync(`DELETE FROM outbox WHERE id = ?`, [id]);
        //    }
        // });
        // If we hit the limit, there's more to sync. Call it again.
        if (pending.length === BATCH_SIZE) {
          return await this.offlineFirstsyncOutbox(db);
        }
      }
      return { success: true, count: response.processedIds.length };
    } catch (error) {
      console.error("Batch sync failed:", error);
      return { success: false, count: 0, error };
    }
  },
  // Get sync status
  async getSyncStatus(db: SQLite.SQLiteDatabase) {
    const pending = await db.getAllAsync(
      `SELECT COUNT(*) as count FROM outbox WHERE synced_at IS NULL`,
    );
    const total = await db.getAllAsync(`SELECT COUNT(*) as count FROM outbox`);

    return {
      pending: (pending[0] as any).count,
      total: (total[0] as any).count,
    };
  },

  // Clear old synced items (optional)
  async clearOldSynced(
    db: SQLite.SQLiteDatabase,
    olderThan: number = 7 * 24 * 60 * 60 * 1000,
  ) {
    // 7 days default
    const cutoff = Date.now() - olderThan;
    await db.runAsync(
      `DELETE FROM outbox WHERE synced_at IS NOT NULL AND created_at < ?`,
      [cutoff],
    );
  },
};
