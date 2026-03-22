import { getDatabase } from "@/config/sqliteDatabase";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import {
  DATABASE_ID,
  databases,
  Query,
  TICKETS_COLLECTION_ID,
} from "../config/appWrite";

export interface GuestListStatus {
  totalGuests: number;
  downloadedGuests: number;
  isDownloaded: boolean;
  lastSyncTime: number | null;
}

export const guestListService = {
  async downloadEventGuestList(
    eventId: string,
    onProgress?: (progress: number) => void,
  ) {
    try {
      // 1. Prevent phone from sleeping during the long download
      await activateKeepAwakeAsync();

      const db = await getDatabase();
      await db.runAsync(`DELETE FROM guest_list WHERE event_id = ?`, [eventId]);

      let cursor: string | undefined;
      let totalDownloaded = 0;

      const countResult = await databases.listDocuments(
        DATABASE_ID,
        TICKETS_COLLECTION_ID,
        [Query.equal("eventId", eventId), Query.limit(1)],
      );
      const totalTickets = countResult.total;

      do {
        const batch = await databases.listDocuments(
          DATABASE_ID,
          TICKETS_COLLECTION_ID,
          [
            Query.equal("eventId", eventId),
            Query.limit(100), // Appwrite Cloud default limit is 100
            Query.orderAsc("$id"), // Required for stable cursor pagination
            ...(cursor ? [Query.cursorAfter(cursor)] : []),
          ],
        );

        if (batch.documents.length === 0) break;

        // 2. High-speed batch insertion
        await db.withTransactionAsync(async () => {
          for (const ticket of batch.documents) {
            await db.runAsync(
              `INSERT INTO guest_list (ticket_id, ticket_data, event_id, downloaded_at, is_checked_in) 
             VALUES (?, ?, ?, ?, ?)`,
              [
                ticket.$id,
                JSON.stringify(ticket), // Consider stripping this to just needed fields
                eventId,
                Date.now(),
                ticket.checkedIn ? 1 : 0,
              ],
            );
          }
        });

        totalDownloaded += batch.documents.length;
        cursor = batch.documents[batch.documents.length - 1]?.$id;

        onProgress?.(totalDownloaded / totalTickets); // Pass 0.0 to 1.0 for Progress.Bar
      } while (cursor);

      await deactivateKeepAwake();
      return { success: true, count: totalDownloaded };
    } catch (error) {
      await deactivateKeepAwake();

      return { success: false, error };
    }
  },
  // Get guest list download status
  async getGuestListStatus(eventId: string): Promise<GuestListStatus> {
    try {
      const db = await getDatabase();

      const result = await db.getAllAsync(
        `SELECT 
           COUNT(*) as total,
           SUM(CASE WHEN downloaded_at > 0 THEN 1 ELSE 0 END) as downloaded,
           MAX(downloaded_at) as last_sync
         FROM guest_list 
         WHERE event_id = ?`,
        [eventId],
      );

      const status = result[0] as any;

      return {
        totalGuests: status?.total || 0,
        downloadedGuests: status?.downloaded || 0,
        isDownloaded: (status?.downloaded || 0) > 0,
        lastSyncTime: status?.last_sync || null,
      };
    } catch (error) {
      return {
        totalGuests: 0,
        downloadedGuests: 0,
        isDownloaded: false,
        lastSyncTime: null,
      };
    }
  },

  // Look up a ticket in local guest list (ultra-fast, offline)
  async findTicketInLocalList(ticketId: string, eventId: string) {
    try {
      const db = await getDatabase();

      const result = await db.getAllAsync(
        `SELECT * FROM guest_list 
         WHERE ticket_id = ? AND event_id = ? 
         LIMIT 1`,
        [ticketId, eventId],
      );

      if (result.length === 0) {
        return { found: false };
      }

      const record = result[0] as any;
      const ticketData = JSON.parse(record.ticket_data);

      return {
        found: true,
        ticket: {
          ...ticketData,
          // Override with local check-in status
          checkedIn: record.is_checked_in === 1,
          checkedInAt: record.checked_in_at
            ? new Date(record.checked_in_at).toISOString()
            : null,
          checkedInBy: record.checked_in_by,
        },
        localRecord: record,
      };
    } catch (error) {
      return { found: false, error };
    }
  },

  // Update local check-in status (used when offline)
  async updateLocalCheckIn(
    ticketId: string,
    eventId: string,
    checkedInBy: string,
  ) {
    try {
      const db = await getDatabase();

      await db.runAsync(
        `UPDATE guest_list 
         SET is_checked_in = 1, 
             checked_in_at = ?, 
             checked_in_by = ?,
             synced_at = NULL
         WHERE ticket_id = ? AND event_id = ?`,
        [Date.now(), checkedInBy, ticketId, eventId],
      );

      return { success: true };
    } catch (error) {
      return { success: false, error };
    }
  },

  // Sync local check-ins back to Appwrite (your existing outbox service handles this)
  // Get all guests for an event (for searching)
  async searchGuests(eventId: string, searchTerm: string) {
    try {
      const db = await getDatabase();

      const results = await db.getAllAsync(
        `SELECT * FROM guest_list 
         WHERE event_id = ? 
         AND (
           ticket_data LIKE ? 
           OR json_extract(ticket_data, '$.attendeeName') LIKE ?
           OR json_extract(ticket_data, '$.attendeeEmail') LIKE ?
         )
         LIMIT 50`,
        [eventId, `%${searchTerm}%`, `%${searchTerm}%`, `%${searchTerm}%`],
      );

      return results.map((r: any) => JSON.parse(r.ticket_data));
    } catch (error) {
      return [];
    }
  },

  // Clear old guest lists to save space
  async clearOldGuestLists(olderThanDays: number = 30) {
    try {
      const db = await getDatabase();
      const cutoff = Date.now() - olderThanDays * 24 * 60 * 60 * 1000;

      await db.runAsync(`DELETE FROM guest_list WHERE downloaded_at < ?`, [
        cutoff,
      ]);

      return { success: true };
    } catch (error) {
      return { success: false };
    }
  },
};
