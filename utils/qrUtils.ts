import * as Crypto from "expo-crypto";

export interface TicketQRData {
  ticketId: string;
  userId: string;
  eventId: string;
  eventName: string;
  purchaseDate: string;
  hash?: string;
}

export const generateTicketQRData = async (
  ticketData: Omit<TicketQRData, "hash">,
) => {
  const hash = await generateTicketHash(ticketData);

  const qrData: TicketQRData = {
    ...ticketData,
    hash,
  };

  const qrString = JSON.stringify(qrData);

  return {
    qrString,
    qrData,
    qrCode: `data:image/png;base64,${qrString}`,
  };
};

const generateTicketHash = async (data: any): Promise<string> => {
  const stringToHash = `${data.ticketId}-${data.userId}-${data.eventId}-${data.purchaseDate}-${process.env.EXPO_PUBLIC_QR_SECRET || "default-secret"}`;

  const digest = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    stringToHash,
  );

  return digest.substring(0, 16);
};

export const validateTicketQR = async (
  qrData: TicketQRData,
): Promise<boolean> => {
  const expectedHash = await generateTicketHash(qrData);

  return qrData.hash === expectedHash;
};

// Alternative: If you REALLY need a sync version (NOT recommended)
// You can use this fallback that doesn't rely on expo-crypto
export const generateSimpleId = (data: any): string => {
  const stringToHash = `${data.ticketId}-${data.userId}-${data.eventId}-${data.purchaseDate}`;

  // Simple hash function (less secure, but sync)
  let hash = 0;
  for (let i = 0; i < stringToHash.length; i++) {
    const char = stringToHash.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32-bit integer
  }

  // Convert to hex string
  return Math.abs(hash).toString(16).substring(0, 16);
};
