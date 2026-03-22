import {
  Account,
  Client,
  Databases,
  Functions,
  ID,
  Query,
  Storage,
  ExecutionMethod,
} from "react-native-appwrite";

const client = new Client()
  .setEndpoint(process.env.EXPO_PUBLIC_APPWRITE_ENDPOINT as string)
  .setProject(process.env.EXPO_PUBLIC_APPWRITE_PROJECT_ID as string)
  .setPlatform(process.env.EXPO_PUBLIC_APPWRITE_PLATFORM as string);

export const account = new Account(client);
export const databases = new Databases(client);
export const storage = new Storage(client);
const functions = new Functions(client);

export const DATABASE_ID = process.env
  .EXPO_PUBLIC_APPWRITE_DATABASE_ID as string;
export const EVENTS_COLLECTION_ID = process.env
  .EXPO_PUBLIC_APPWRITE_EVENTS_COLLECTION_ID as string;
export const TICKETS_COLLECTION_ID = process.env
  .EXPO_PUBLIC_APPWRITE_TICKETS_COLLECTION_ID as string;
export const CHECKINS_COLLECTION_ID = process.env
  .EXPO_PUBLIC_APPWRITE_CHECKINS_COLLECTION_ID as string;
export const USERS_COLLECTION_ID = process.env
  .EXPO_PUBLIC_APPWRITE_USERS_COLLECTION_ID as string;
export const BUCKET_ID = process.env.EXPO_PUBLIC_APPWRITE_BUCKET_ID! as string;

export { client, ID, Query, functions, ExecutionMethod };
