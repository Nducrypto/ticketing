import { ticketService } from "@/services/tickets";
import { validateTicketQR } from "./qrUtils";

type ScanContext = {
  data: string;
  currentUser: any;
  eventId: string;
  onSuccess: (result: any) => void;
  onError: (message: string) => void;
  onComplete: () => void;
  result?: any;
};

const steps = [
  //   async (ctx: ScanContext) => {
  async (ctx: any) => {
    const qrData = JSON.parse(ctx.data);
    const isValid = await validateTicketQR(qrData);
    if (!isValid) throw new Error("Invalid QR signature");
    return { ...ctx, qrData };
  },

  async (ctx: any) => {
    if (ctx.qrData.eventId && ctx.qrData.eventId !== ctx.eventId) {
      throw new Error("Wrong event");
    }
    return ctx;
  },

  async (ctx: any) => {
    const result: any = await ticketService.checkInTicket(
      ctx.qrData.ticketId,
      ctx.currentUser.$id,
      ctx.eventId,
    );
    if (!result.success) throw new Error(result.error as string);
    return { ...ctx, result };
  },
];

export const executeScan = async (ctx: ScanContext) => {
  try {
    let currentCtx = ctx;
    for (const step of steps) {
      currentCtx = await step(currentCtx);
    }
    ctx.onSuccess(currentCtx.result);
  } catch (error: any) {
    ctx.onError(error.message);
  } finally {
    ctx.onComplete();
  }
};
