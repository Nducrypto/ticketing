import NetInfo from "@react-native-community/netinfo";

export async function checkNetworkConnectivity(): Promise<boolean> {
  const netInfo = await NetInfo.fetch();
  return netInfo.isConnected ?? false;
}
