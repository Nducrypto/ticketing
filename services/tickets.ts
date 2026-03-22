import { checkNetworkConnectivity } from "@/utils/network";
import { generateTicketQRData } from "@/utils/qrUtils";
import {
  CHECKINS_COLLECTION_ID,
  client,
  DATABASE_ID,
  databases,
  EVENTS_COLLECTION_ID,
  functions,
  ID,
  Query,
  TICKETS_COLLECTION_ID,
} from "../config/appWrite";
import { getDatabase } from "../config/sqliteDatabase";
import { guestListService } from "./guestListService";
import { outboxService } from "./outboxService";
import { functionId } from "@/constants/appwrite";
import { ExecutionMethod } from "react-native-appwrite";

export interface TicketData {
  ticketId: string;
  userId: string;
  eventId: string;
  eventName: string;
  eventDate: string;
  attendeeName: string;
  attendeeEmail: string;
  status: "active" | "used" | "cancelled";
  purchaseDate: string;
  quantity: number;
  price: number;
}

export const ticketService = {
  // async createTicket(ticketData: any, totalTickets: any) {
  //   //
  //   try {
  //     const execution = await functions.createExecution(
  //       functionId.api,
  //       JSON.stringify(ticketData),
  //       false,
  //       "/tickets/create",
  //       ExecutionMethod.POST,
  //       {
  //         "Content-Type": "application/json",
  //         "x-action": "createTicket",
  //       },
  //     );

  //     const result = JSON.parse(execution.responseBody);
  //     return result;
  //   } catch (error: any) {
  //     console.log("error: ", error.message);
  //     return { success: false, error };
  //   }
  // },
  // Create a new ticket with QR code
  async createTicket(ticketData: any, totalTickets: any) {
    try {
      const event = await databases.getDocument(
        DATABASE_ID,
        EVENTS_COLLECTION_ID,
        ticketData.eventId,
      );

      if (event.availableTickets < ticketData.quantity) {
        return {
          success: false,
          error: "Not enough tickets available",
        };
      }

      const ticketId = ID.unique();
      const purchaseDate = new Date().toISOString();

      // Generate QR code data
      const qrData = await generateTicketQRData({
        ticketId,
        ...ticketData,
        purchaseDate,
      });

      // Create ticket in Appwrite
      const ticket = await databases.createDocument(
        DATABASE_ID,
        TICKETS_COLLECTION_ID,
        ticketId,
        {
          ticketId,
          ...ticketData,
          qrCode: qrData.qrCode,
          qrCodeData: qrData.qrString,
          status: "active",
          purchaseDate,
          checkedIn: false,
        },
      );

      await databases.updateDocument(
        DATABASE_ID,
        EVENTS_COLLECTION_ID,
        ticketData.eventId,
        {
          availableTickets: Number(
            event.availableTickets - ticketData?.quantity,
          ),
        },
      );

      return { success: true, ticket, qrData };
    } catch (error) {
      return { success: false, error };
    }
  },

  // Get user's tickets
  async getUserTickets(userId: string, limit: number = 25, offset: number = 0) {
    try {
      const tickets = await databases.listDocuments(
        DATABASE_ID,
        TICKETS_COLLECTION_ID,
        [
          Query.equal("userId", userId),
          Query.orderDesc("purchaseDate"),
          Query.limit(limit),
          Query.offset(offset),
        ],
      );

      return { success: true, tickets: tickets.documents };
    } catch (error) {
      return { success: false, error };
    }
  },

  // Get ticket by ID
  async getTicket(ticketId: string) {
    try {
      const ticket = await databases.getDocument(
        DATABASE_ID,
        TICKETS_COLLECTION_ID,
        ticketId,
      );
      return { success: true, ticket };
    } catch (error: any) {
      if (error.code === 404) {
        return { success: false, error: "Ticket not found" };
      }
      return { success: false, error };
    }
  },

  // async checkInTicket(ticketId: string, checkedInBy: string, eventId: string) {
  //   try {
  //     // FIRST: Check if we have local guest list data for this ticket
  //     // This is NEW - tries to find ticket in pre-downloaded guest list
  //     const localTicket = await guestListService.findTicketInLocalList(
  //       ticketId,
  //       eventId,
  //     );

  //     // Check online status
  //     const isOnline = await checkNetworkConnectivity();

  //     if (localTicket.found) {
  //       if (localTicket.ticket.checkedIn) {
  //         return { success: false, error: "Ticket already checked in" };
  //       }

  //       // Update local check-in status immediately
  //       await guestListService.updateLocalCheckIn(
  //         ticketId,
  //         eventId,
  //         checkedInBy,
  //       );

  //       if (isOnline) {
  //         try {
  //           await Promise.all([
  //             databases.updateDocument(
  //               DATABASE_ID,
  //               TICKETS_COLLECTION_ID,
  //               ticketId,
  //               {
  //                 checkedIn: true,
  //                 checkedInAt: new Date().toISOString(),
  //                 checkedInBy,
  //                 status: "used",
  //               },
  //             ),

  //             this.createCheckInRecord({
  //               ticketId,
  //               eventId,
  //               userId: localTicket.ticket.userId,
  //               checkedInBy,
  //               checkedInAt: new Date().toISOString(),
  //               method: "qr_scan",
  //             }).catch(console.error),
  //           ]);

  //           return {
  //             success: true,
  //             ticket: {
  //               ...localTicket.ticket,
  //               checkedIn: true,
  //               checkedInAt: new Date().toISOString(),
  //               checkedInBy,
  //             },
  //             offline: false,
  //           };
  //         } catch (syncError) {
  //           const db = await getDatabase();
  //           await outboxService.addToOutbox(db, ticketId, checkedInBy, {
  //             eventId,
  //             userId: localTicket.ticket.userId,
  //             attendeeName: localTicket.ticket.attendeeName,
  //             attendeeEmail: localTicket.ticket.attendeeEmail,
  //           });

  //           return {
  //             success: true,
  //             ticket: {
  //               ...localTicket.ticket,
  //               checkedIn: true,
  //               checkedInAt: new Date().toISOString(),
  //               checkedInBy,
  //             },
  //             offline: true,
  //             message: "Check-in saved. Will sync when online.",
  //           };
  //         }
  //       } else {
  //         // OFFLINE + LOCAL DATA: Queue for later sync

  //         const db = await getDatabase();

  //         await outboxService.addToOutbox(db, ticketId, checkedInBy, {
  //           eventId,
  //           userId: localTicket.ticket.userId,
  //           attendeeName: localTicket.ticket.attendeeName,
  //           attendeeEmail: localTicket.ticket.attendeeEmail,
  //         });

  //         return {
  //           success: true,
  //           ticket: {
  //             ...localTicket.ticket,
  //             checkedIn: true,
  //             checkedInAt: new Date().toISOString(),
  //             checkedInBy,
  //           },
  //           offline: true,
  //           message: "Check-in saved locally. Will sync when online.",
  //         };
  //       }
  //     }

  //     // EXISTING CODE: No local data found - fall back to your original flow
  //     if (!isOnline) {

  //       const db = await getDatabase();

  //       await outboxService.addToOutbox(db, ticketId, checkedInBy, {
  //         eventId: eventId,
  //       });

  //       return {
  //         success: true,
  //         ticket: {
  //           $id: ticketId,
  //           ticketId: ticketId,
  //           eventId: eventId,
  //           checkedIn: true,
  //           checkedInAt: new Date().toISOString(),
  //           checkedInBy,
  //           status: "used",
  //           attendeeName: "Pending sync...",
  //           attendeeEmail: "Pending sync...",
  //         },
  //         offline: true,
  //         message: "Check-in saved locally. Will sync when online.",
  //       };
  //     }

  //     try {
  //       const ticket = await databases.getDocument(
  //         DATABASE_ID,
  //         TICKETS_COLLECTION_ID,
  //         ticketId,
  //       );

  //       if (ticket.checkedIn) {
  //         return { success: false, error: "Ticket already checked in" };
  //       }

  //       if (ticket.eventId !== eventId) {
  //         return {
  //           success: false,
  //           error: "This ticket is for a different event",
  //         };
  //       }

  //       if (ticket.status !== "active") {
  //         return { success: false, error: `Ticket is ${ticket.status}` };
  //       }

  //       const updatedTicket = await databases.updateDocument(
  //         DATABASE_ID,
  //         TICKETS_COLLECTION_ID,
  //         ticketId,
  //         {
  //           checkedIn: true,
  //           checkedInAt: new Date().toISOString(),
  //           checkedInBy,
  //           status: "used",
  //         },
  //       );

  //       this.createCheckInRecord({
  //         ticketId,
  //         eventId: ticket.eventId,
  //         userId: ticket.userId,
  //         checkedInBy,
  //         checkedInAt: new Date().toISOString(),
  //         method: "qr_scan",
  //       }).catch(console.error);

  //       return { success: true, ticket: updatedTicket, offline: false };
  //     } catch (appwriteError) {
  //       return {
  //         success: false,
  //         error: "Failed to verify ticket. Please try again.",
  //       };
  //     }
  //   } catch (error) {
  //     return { success: false, error: "Failed to process check-in" };
  //   }
  // },
  async checkInTicket(ticketId: string, checkedInBy: string, eventId: string) {
    try {
      const isOnline = await checkNetworkConnectivity();
      const localTicket = await guestListService.findTicketInLocalList(
        ticketId,
        eventId,
      );

      // 1. Handle Local Data (Primary path)
      if (localTicket.found) {
        if (localTicket.ticket.checkedIn)
          return { success: false, error: "Ticket already checked in" };

        await guestListService.updateLocalCheckIn(
          ticketId,
          eventId,
          checkedInBy,
        );

        if (isOnline) {
          return await helper.syncLocalCheckInToRemote(
            localTicket.ticket,
            checkedInBy,
          );
        }
        return await helper.queueOfflineCheckIn(
          localTicket.ticket,
          checkedInBy,
        );
      }

      // 2. Handle Remote Data (Fallback path)
      if (!isOnline) {
        return await helper.queueOfflineCheckIn(
          { $id: ticketId, eventId } as any,
          checkedInBy,
          true,
        );
      }

      return await helper.handleRemoteCheckIn(ticketId, eventId, checkedInBy);
    } catch (error) {
      console.error("Check-in error:", error);
      return { success: false, error: "Failed to process check-in" };
    }
  },
  async offlineFirstcheckInTicket(
    ticketId: string,
    checkedInBy: string,
    eventId: string,
  ) {
    try {
      const localTicket = await guestListService.findTicketInLocalList(
        ticketId,
        eventId,
      );

      if (localTicket.found) {
        if (localTicket.ticket.checkedIn) {
          return { success: false, error: "Ticket already checked in" };
        }

        await guestListService.updateLocalCheckIn(
          ticketId,
          eventId,
          checkedInBy,
        );
      }

      const db = await getDatabase();
      const outboxData = {
        eventId,
        userId: localTicket.found ? localTicket.ticket.userId : "unknown",
        attendeeName: localTicket.found
          ? localTicket.ticket.attendeeName
          : "Unknown",
        attendeeEmail: localTicket.found
          ? localTicket.ticket.attendeeEmail
          : "Unknown",
      };

      await outboxService.addToOutbox(db, ticketId, checkedInBy, outboxData);

      // 3. TRIGGER BACKGROUND BATCH SYNC
      this.syncPendingCheckIns().catch((err) =>
        console.error("Sync Error:", err),
      );

      return {
        success: true,
        ticket: localTicket.found
          ? {
              ...localTicket.ticket,
              checkedIn: true,
              checkedInAt: new Date().toISOString(),
              checkedInBy,
            }
          : { ticketId, eventId, checkedIn: true },
        message: "Check-in recorded. Syncing with server...",
        offline: true, // We treat everything as "offline-first" for speed
      };
    } catch (error) {
      console.error("Check-in Error:", error);
      return { success: false, error: "Failed to process check-in" };
    }
  },
  // async checkInTicket(ticketId: string, checkedInBy: string, eventId: string) {
  //
  //   try {
  //     // FIRST check if online
  //     const isOnline = await checkNetworkConnectivity();

  //     if (!isOnline) {
  //       // OFFLINE MODE - Store directly in outbox without trying to fetch from Appwrite
  //

  //       // We don't have ticket details, so store minimal info
  //       // The ticket ID and event ID come from the QR code
  //       const db = await getDatabase();

  //       await outboxService.addToOutbox(db, ticketId, checkedInBy, {
  //         eventId: eventId,
  //         // We don't have userId, attendeeName, etc. when offline
  //         // These will be fetched during sync
  //       });

  //       // Return optimistic success with minimal ticket info
  //       return {
  //         success: true,
  //         ticket: {
  //           $id: ticketId,
  //           ticketId: ticketId,
  //           eventId: eventId,
  //           checkedIn: true,
  //           checkedInAt: new Date().toISOString(),
  //           checkedInBy,
  //           status: "used",
  //           // These will be populated when online sync happens
  //           attendeeName: "Pending sync...",
  //           attendeeEmail: "Pending sync...",
  //         },
  //         offline: true,
  //         message: "Check-in saved locally. Will sync when online.",
  //       };
  //     }

  //     // ONLINE MODE - Normal flow
  //     try {
  //       // Verify the ticket exists and is valid
  //       const ticket = await databases.getDocument(
  //         DATABASE_ID,
  //         TICKETS_COLLECTION_ID,
  //         ticketId,
  //       );

  //       if (ticket.checkedIn) {
  //         return { success: false, error: "Ticket already checked in" };
  //       }

  //       if (ticket.eventId !== eventId) {
  //         return {
  //           success: false,
  //           error: "This ticket is for a different event",
  //         };
  //       }

  //       if (ticket.status !== "active") {
  //         return { success: false, error: `Ticket is ${ticket.status}` };
  //       }

  //       // Update ticket
  //       const updatedTicket = await databases.updateDocument(
  //         DATABASE_ID,
  //         TICKETS_COLLECTION_ID,
  //         ticketId,
  //         {
  //           checkedIn: true,
  //           checkedInAt: new Date().toISOString(),
  //           checkedInBy,
  //           status: "used",
  //         },
  //       );

  //       // Create check-in record (don't await)
  //       this.createCheckInRecord({
  //         ticketId,
  //         eventId: ticket.eventId,
  //         userId: ticket.userId,
  //         checkedInBy,
  //         checkedInAt: new Date().toISOString(),
  //         method: "qr_scan",
  //       }).catch(console.error);

  //       return { success: true, ticket: updatedTicket, offline: false };
  //     } catch (appwriteError) {
  //
  //       return {
  //         success: false,
  //         error: "Failed to verify ticket. Please try again.",
  //       };
  //     }
  //   } catch (error) {
  //
  //     return { success: false, error: "Failed to process check-in" };
  //   }
  // },
  // Sync pending check-ins (call this when app comes online)
  async syncPendingCheckIns() {
    try {
      const db = await getDatabase();
      await outboxService.syncOutbox(db);
      return { success: true };
    } catch (error) {
      return { success: false, error };
    }
  },

  // Subscribe to ticket updates
  subscribeToEvent(ticketId: string, callback: (event: any) => void) {
    const channel = `databases.${DATABASE_ID}.collections.${TICKETS_COLLECTION_ID}.documents.${ticketId}`;

    const unsubscribe = client.subscribe(channel, (response) => {
      callback(response.payload);
    });

    return unsubscribe;
  },

  // Create check-in record
  async createCheckInRecord(data: any) {
    try {
      await databases.createDocument(
        DATABASE_ID,
        CHECKINS_COLLECTION_ID,
        ID.unique(),
        data,
      );
    } catch (error) {}
  },

  // Verify ticket (read-only, no update)
  async verifyTicket(ticketId: string) {
    try {
      const ticket = await databases.getDocument(
        DATABASE_ID,
        TICKETS_COLLECTION_ID,
        ticketId,
      );

      if (ticket.status !== "active")
        return { success: false, error: "Ticket inactive" };
      if (ticket.checkedIn === true)
        return { success: false, error: "Already used" };

      return { success: true, ticket };
    } catch (error: any) {
      if (error.code === 404)
        return { success: false, error: "Ticket not found in DB" };
      return { success: false, error: "System Error" };
    }
  },

  // Get event check-in stats
  async getEventStats(eventId: string) {
    try {
      const event = await databases.getDocument(
        DATABASE_ID,
        EVENTS_COLLECTION_ID,
        eventId,
      );

      const checkedInTickets = await databases.listDocuments(
        DATABASE_ID,
        TICKETS_COLLECTION_ID,
        [
          Query.equal("eventId", eventId),
          Query.equal("checkedIn", true),
          Query.limit(1),
        ],
      );

      return {
        success: true,
        stats: {
          total: event.soldTickets || 0,
          checkedIn: checkedInTickets.total,
          active: (event.soldTickets || 0) - checkedInTickets.total,
          percentage:
            event.soldTickets > 0
              ? (checkedInTickets.total / event.soldTickets) * 100
              : 0,
        },
      };
    } catch (error) {
      return { success: false, error };
    }
  },

  // Get check-in history
  async getEventCheckIns(eventId: string, limit: number = 50) {
    try {
      const checkins: any = await databases.listDocuments(
        DATABASE_ID,
        CHECKINS_COLLECTION_ID,
        [
          Query.equal("eventId", eventId),
          Query.orderDesc("checkedInAt"),
          Query.limit(limit),
        ],
      );

      return { success: true, checkins: checkins.documents };
    } catch (error) {
      return { success: false, error };
    }
  },

  // Subscribe to check-in updates
  subscribeToEventCheckIns(eventId: string, callback: (checkin: any) => void) {
    const unsubscribe = client.subscribe(
      `databases.${DATABASE_ID}.collections.${CHECKINS_COLLECTION_ID}.documents`,
      (response: any) => {
        if (response.payload?.eventId === eventId) {
          callback(response.payload);
        }
      },
    );
    return unsubscribe;
  },

  // Export check-in data
  async exportCheckInData(eventId: string) {
    try {
      const tickets = await databases.listDocuments(
        DATABASE_ID,
        TICKETS_COLLECTION_ID,
        [Query.equal("eventId", eventId)],
      );

      const csvData = tickets.documents.map((ticket) => ({
        "Ticket ID": ticket.ticketId,
        "Attendee Name": ticket.attendeeName,
        "Attendee Email": ticket.attendeeEmail,
        Status: ticket.status,
        "Checked In": ticket.checkedIn ? "Yes" : "No",
        "Check-in Time": ticket.checkedInAt
          ? new Date(ticket.checkedInAt).toLocaleString()
          : "N/A",
        "Purchase Date": new Date(ticket.purchaseDate).toLocaleString(),
      }));

      return { success: true, data: csvData };
    } catch (error) {
      return { success: false, error };
    }
  },

  // Undo check-in
  async undoCheckIn(ticketId: string) {
    try {
      const updated = await databases.updateDocument(
        DATABASE_ID,
        TICKETS_COLLECTION_ID,
        ticketId,
        {
          checkedIn: false,
          checkedInAt: null,
          checkedInBy: null,
          status: "active",
        },
      );
      return { success: true, ticket: updated };
    } catch (error) {
      return { success: false, error };
    }
  },

  // Get outbox status
  async getOutboxStatus() {
    try {
      const db = await getDatabase();
      const status = await outboxService.getSyncStatus(db);
      return { success: true, ...status };
    } catch (error) {
      return { success: false, error };
    }
  },
};

const helper = {
  async syncLocalCheckInToRemote(ticket: any, checkedInBy: string) {
    const checkInData = {
      checkedIn: true,
      checkedInAt: new Date().toISOString(),
      checkedInBy,
      status: "used",
    };

    try {
      (await databases.updateDocument(
        DATABASE_ID,
        TICKETS_COLLECTION_ID,
        ticket.$id,
        checkInData,
      ),
        await ticketService
          .createCheckInRecord({
            ticketId: ticket.$id,
            eventId: ticket.eventId,
            userId: ticket.userId,
            checkedInBy,
            checkedInAt: checkInData.checkedInAt,
            method: "qr_scan",
          })
          .catch(console.error));

      return {
        success: true,
        ticket: { ...ticket, ...checkInData },
        offline: false,
      };
    } catch (error) {
      return await helper.queueOfflineCheckIn(ticket, checkedInBy);
    }
  },
  async queueOfflineCheckIn(
    ticket: any,
    checkedInBy: string,
    isPartial = false,
  ) {
    const db = await getDatabase();
    await outboxService.addToOutbox(db, ticket.$id, checkedInBy, {
      eventId: ticket.eventId,
      userId: ticket.userId,
      attendeeName: ticket.attendeeName || "Pending sync...",
      attendeeEmail: ticket.attendeeEmail || "Pending sync...",
    });

    return {
      success: true,
      ticket: {
        ...ticket,
        checkedIn: true,
        checkedInAt: new Date().toISOString(),
        checkedInBy,
        status: "used",
      },
      offline: true,
      message: "Check-in saved locally. Will sync when online.",
    };
  },
  async handleRemoteCheckIn(
    ticketId: string,
    eventId: string,
    checkedInBy: string,
  ) {
    try {
      const ticket = await databases.getDocument(
        DATABASE_ID,
        TICKETS_COLLECTION_ID,
        ticketId,
      );

      if (ticket.checkedIn)
        return { success: false, error: "Ticket already checked in" };
      if (ticket.eventId !== eventId)
        return { success: false, error: "Ticket is for a different event" };
      if (ticket.status !== "active")
        return { success: false, error: `Ticket is ${ticket.status}` };

      const updated = await databases.updateDocument(
        DATABASE_ID,
        TICKETS_COLLECTION_ID,
        ticketId,
        {
          checkedIn: true,
          checkedInAt: new Date().toISOString(),
          checkedInBy,
          status: "used",
        },
      );

      ticketService
        .createCheckInRecord({
          /* ...params... */
        })
        .catch(console.error);
      return { success: true, ticket: updated, offline: false };
    } catch (e) {
      return {
        success: false,
        error: "Failed to verify ticket. Please try again.",
      };
    }
  },
};
