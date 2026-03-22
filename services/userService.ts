import {
  DATABASE_ID,
  databases,
  Query,
  USERS_COLLECTION_ID,
} from "../config/appWrite";

export const userService = {
  // Get user by ID from your custom collection
  async getUserById(userId: string) {
    try {
      const users = await databases.listDocuments(
        DATABASE_ID,
        USERS_COLLECTION_ID,
        [Query.equal("userId", userId)],
      );

      if (users.documents.length > 0) {
        return { success: true, user: users.documents[0] };
      }
      return { success: false, error: "User not found" };
    } catch (error) {
      return { success: false, error };
    }
  },

  // Get multiple users by IDs
  async getUsersByIds(userIds: string[]) {
    try {
      const users = await databases.listDocuments(
        DATABASE_ID,
        USERS_COLLECTION_ID,
        [Query.equal("userId", userIds)],
      );

      return { success: true, users: users.documents };
    } catch (error) {
      return { success: false, error };
    }
  },
};
