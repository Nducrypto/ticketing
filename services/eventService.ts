// services/eventService.ts
import * as FileSystem from "expo-file-system";
import {
  BUCKET_ID,
  client,
  DATABASE_ID,
  databases,
  EVENTS_COLLECTION_ID,
  ID,
  Query,
  storage,
} from "../config/appWrite";

export interface EventData {
  title: string;
  description: string;
  date: string;
  time: string;
  venue: string;
  address: string;
  city: string;
  category: string;
  image?: string;
  totalTickets: number;
  availableTickets: number;
  price: number;
  organizerId: string;
  status: "draft" | "published" | "cancelled" | "completed";
}

export const eventService = {
  // Create a new event
  async createEvent(eventData: Omit<EventData, "availableTickets" | "status">) {
    try {
      const event = await databases.createDocument(
        DATABASE_ID,
        EVENTS_COLLECTION_ID,
        ID.unique(),
        {
          title: eventData.title,
          description: eventData.description,
          date: eventData.date,
          time: eventData.time,
          venue: eventData.venue,
          address: eventData.address,
          city: eventData.city,
          category: eventData.category,
          image: eventData.image || "",
          totalTickets: eventData.totalTickets,
          availableTickets: eventData.totalTickets,
          price: eventData.price,
          organizerId: eventData.organizerId,
          status: "published",
        },
      );

      return { success: true, event };
    } catch (error) {
      return { success: false, error };
    }
  },

  // Upload event image - FIXED VERSION
  async uploadEventImage(imageUri: string) {
    try {
      // Generate a unique filename
      const filename = `event_${Date.now()}.jpg`;

      // Create file info object in the format Appwrite expects for React Native
      const fileToUpload = {
        name: filename,
        type: "image/jpeg",
        size: 0, // Will be determined by Appwrite
        uri: imageUri,
      };

      // Upload to Appwrite Storage
      const uploadedFile = await storage.createFile(
        BUCKET_ID,
        ID.unique(),
        fileToUpload,
      );

      //   this is for paid appWrite plan to Get file preview URL
      //   const fileUrl = storage.getFilePreview(BUCKET_ID, uploadedFile.$id);

      //   this is for free appWrite plan to Get file preview URL
      const fileUrl = storage.getFileView(BUCKET_ID, uploadedFile.$id);

      return {
        success: true,
        fileId: uploadedFile.$id,
        fileUrl: fileUrl.toString(),
      };
    } catch (error) {
      return { success: false, error };
    }
  },

  // Alternative method using FileSystem to get file info
  async uploadEventImageWithInfo(imageUri: string) {
    try {
      // Get file info using FileSystem
      const fileInfo = await FileSystem.getInfoAsync(imageUri);

      if (!fileInfo.exists) {
        throw new Error("File does not exist");
      }

      // Generate filename from URI or create one
      const filename = imageUri.split("/").pop() || `event_${Date.now()}.jpg`;

      // Create file object for Appwrite
      const fileToUpload = {
        name: filename,
        type: "image/jpeg",
        size: fileInfo.size || 0,
        uri: imageUri,
      };

      // Upload to Appwrite Storage
      const uploadedFile = await storage.createFile(
        BUCKET_ID,
        ID.unique(),
        fileToUpload,
      );

      // Get file preview URL
      const fileUrl = storage.getFilePreview(BUCKET_ID, uploadedFile.$id);

      return {
        success: true,
        fileId: uploadedFile.$id,
        fileUrl: fileUrl.toString(),
      };
    } catch (error) {
      return { success: false, error };
    }
  },

  // Alternative method using FormData (works well with React Native)
  async uploadEventImageFormData(imageUri: string) {
    try {
      let fileSize = 0;

      // Try to get actual file size
      try {
        const fileInfo = await FileSystem.getInfoAsync(imageUri);
        if (fileInfo.exists && fileInfo.size) {
          fileSize = fileInfo.size;
        }
      } catch (sizeError) {}

      const filename = imageUri.split("/").pop() || `event_${Date.now()}.jpg`;

      const fileToUpload = {
        name: filename,
        type: "image/jpeg",
        size: fileSize,
        uri: imageUri,
      };

      const uploadedFile = await storage.createFile(
        BUCKET_ID,
        ID.unique(),
        fileToUpload,
      );

      const fileUrl = storage.getFilePreview(BUCKET_ID, uploadedFile.$id);

      return {
        success: true,
        fileId: uploadedFile.$id,
        fileUrl: fileUrl.toString(),
      };
    } catch (error) {
      return { success: false, error };
    }
  },

  // Get all events with filters
  async getEvents(filters?: {
    city?: string;
    category?: string;
    search?: string;
    date?: string;
    limit?: number;
    offset?: number;
  }) {
    try {
      const queries: any[] = [];

      if (filters?.city) {
        queries.push(Query.equal("city", filters.city));
      }

      if (filters?.category) {
        queries.push(Query.equal("category", filters.category));
      }

      if (filters?.date) {
        const startDate = new Date(filters.date);
        startDate.setHours(0, 0, 0, 0);

        const endDate = new Date(filters.date);
        endDate.setHours(23, 59, 59, 999);

        queries.push(Query.greaterThanEqual("date", startDate.toISOString()));
        queries.push(Query.lessThanEqual("date", endDate.toISOString()));
      }

      if (filters?.search) {
        queries.push(
          Query.or([
            Query.search("title", filters.search),
            Query.search("description", filters.search),
          ]),
        );
      }

      queries.push(Query.equal("status", "published"));
      queries.push(Query.orderAsc("date"));

      if (filters?.limit) {
        queries.push(Query.limit(filters.limit));
      }
      if (filters?.offset) {
        queries.push(Query.offset(filters.offset));
      }

      const response = await databases.listDocuments(
        DATABASE_ID,
        EVENTS_COLLECTION_ID,
        queries,
      );

      const allEvents = response.documents;
      const cities = [...new Set(allEvents.map((e) => e.city))];
      const categories = [...new Set(allEvents.map((e) => e.category))];

      return {
        success: true,
        events: allEvents,
        cities,
        categories,
        total: response.total,
      };
    } catch (error) {
      return { success: false, error };
    }
  },

  // Get event by ID
  async getEventById(eventId: string) {
    try {
      const event = await databases.getDocument(
        DATABASE_ID,
        EVENTS_COLLECTION_ID,
        eventId,
      );

      return { success: true, event };
    } catch (error) {
      return { success: false, error };
    }
  },
  // subscribeToEvent(eventId: string, callback: (event: any) => void) {
  //   // Path: databases.[DB_ID].collections.[COL_ID].documents.[DOC_ID]
  //   const channel = `databases.${DATABASE_ID}.collections.${EVENTS_COLLECTION_ID}.documents.${eventId}`;

  //

  //   // client.subscribe returns the unsubscribe function directly
  //   const unsubscribe = client.subscribe(channel, (response) => {
  //     callback(response.payload);
  //   });

  //   return unsubscribe;
  // },
  subscribeToEvent(eventId: string, callback: (event: any) => void) {
    const channel = `databases.${DATABASE_ID}.collections.${EVENTS_COLLECTION_ID}.documents.${eventId}`;

    const unsubscribe = client.subscribe(channel, (response) => {
      callback(response.payload);
    });

    return unsubscribe;
  },
  // Get events by organizer
  async getOrganizerEvents(organizerId: string) {
    try {
      const response = await databases.listDocuments(
        DATABASE_ID,
        EVENTS_COLLECTION_ID,
        [Query.equal("organizerId", organizerId), Query.orderDesc("date")],
      );

      return { success: true, events: response.documents };
    } catch (error) {
      return { success: false, error };
    }
  },

  // Update event
  async updateEvent(eventId: string, updates: Partial<EventData>) {
    try {
      const event = await databases.updateDocument(
        DATABASE_ID,
        EVENTS_COLLECTION_ID,
        eventId,
        updates,
      );

      return { success: true, event };
    } catch (error) {
      return { success: false, error };
    }
  },

  // Update available tickets count
  async updateAvailableTickets(eventId: string, ticketsSold: number) {
    try {
      const event: any = await this.getEventById(eventId);
      if (!event.success) {
        return { success: false, error: "Event not found" };
      }

      const currentAvailable = event.event.availableTickets;
      const newAvailable = currentAvailable - ticketsSold;

      if (newAvailable < 0) {
        return { success: false, error: "Not enough tickets available" };
      }

      const updatedEvent = await databases.updateDocument(
        DATABASE_ID,
        EVENTS_COLLECTION_ID,
        eventId,
        { availableTickets: newAvailable },
      );

      return { success: true, event: updatedEvent };
    } catch (error) {
      return { success: false, error };
    }
  },

  // Cancel event
  async cancelEvent(eventId: string) {
    try {
      const event = await databases.updateDocument(
        DATABASE_ID,
        EVENTS_COLLECTION_ID,
        eventId,
        { status: "cancelled" },
      );

      return { success: true, event };
    } catch (error) {
      return { success: false, error };
    }
  },

  // Delete event
  async deleteEvent(eventId: string) {
    try {
      await databases.deleteDocument(
        DATABASE_ID,
        EVENTS_COLLECTION_ID,
        eventId,
      );

      return { success: true };
    } catch (error) {
      return { success: false, error };
    }
  },

  // Get featured/upcoming events
  async getFeaturedEvents(limit: number = 5) {
    try {
      const now = new Date().toISOString();

      const response = await databases.listDocuments(
        DATABASE_ID,
        EVENTS_COLLECTION_ID,
        [
          Query.equal("status", "published"),
          Query.greaterThan("date", now),
          Query.orderAsc("date"),
          Query.limit(limit),
        ],
      );

      return { success: true, events: response.documents };
    } catch (error) {
      return { success: false, error };
    }
  },

  // Get events by date range
  async getEventsByDateRange(startDate: string, endDate: string) {
    try {
      const response = await databases.listDocuments(
        DATABASE_ID,
        EVENTS_COLLECTION_ID,
        [
          Query.equal("status", "published"),
          Query.greaterThanEqual("date", startDate),
          Query.lessThanEqual("date", endDate),
          Query.orderAsc("date"),
        ],
      );

      return { success: true, events: response.documents };
    } catch (error) {
      return { success: false, error };
    }
  },

  // Get event statistics for organizer
  async getEventStats(eventId: string) {
    try {
      const event: any = await this.getEventById(eventId);
      if (!event.success) {
        return { success: false, error: "Event not found" };
      }

      const ticketsSold =
        event.event.totalTickets - event.event.availableTickets;
      const soldPercentage = (ticketsSold / event.event.totalTickets) * 100;

      return {
        success: true,
        stats: {
          totalTickets: event.event.totalTickets,
          availableTickets: event.event.availableTickets,
          ticketsSold,
          soldPercentage: soldPercentage.toFixed(2),
          revenue: ticketsSold * event.event.price,
          status: event.event.status,
        },
      };
    } catch (error) {
      return { success: false, error };
    }
  },
};
