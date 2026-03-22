import { ticketService } from "@/services/tickets";
import * as SQLite from "expo-sqlite";
import { getDatabase } from "@/config/sqliteDatabase";
import { checkNetworkConnectivity } from "@/utils/network";

interface LoadTestConfig {
  totalUsers: number;
  timeWindowHours: number;
  batchSize: number;
  eventId: string;
  checkedInBy: string;
  simulateOffline?: boolean;
  offlinePercentage?: number;
}

interface TestResult {
  totalRequests: number;
  successful: number;
  failed: number;
  offlineSaved: number;
  averageResponseTime: number;
  errors: Array<{ timestamp: number; error: string; ticketId: string }>;
  startTime: number;
  endTime: number;
  responseTimes: number[];
}

// Mock network connectivity without Jest
const originalNetworkCheck = checkNetworkConnectivity;

export const loadTestService = {
  async mockNetworkConnectivity(shouldBeOffline: boolean): Promise<boolean> {
    return !shouldBeOffline;
  },

  async generateMockTicketIds(count: number): Promise<string[]> {
    const ticketIds: string[] = [];
    for (let i = 0; i < count; i++) {
      ticketIds.push(
        `TEST_TICKET_${Date.now()}_${i}_${Math.random().toString(36).substr(2, 8)}`,
      );
    }
    return ticketIds;
  },

  simulateNetworkCondition(offlinePercentage: number): boolean {
    const random = Math.random() * 100;
    return random < offlinePercentage;
  },

  async performCheckIn(
    ticketId: string,
    eventId: string,
    checkedInBy: string,
    simulateOffline: boolean,
    offlinePercentage: number,
  ): Promise<{
    success: boolean;
    offline: boolean;
    error?: string;
    time: number;
  }> {
    const startTime = Date.now();

    try {
      const result: any = await ticketService.checkInTicket(
        ticketId,
        checkedInBy,
        eventId,
      );

      return {
        success: result.success,
        offline: result.offline || false,
        time: Date.now() - startTime,
      };
    } catch (error: any) {
      return {
        success: false,
        offline: false,
        error: error?.message || "Unknown error",
        time: Date.now() - startTime,
      };
    }
  },

  // Main load test function
  //   async runLoadTest(config: LoadTestConfig): Promise<TestResult> {
  //     console.log(
  //       `🚀 Starting load test for ${config.totalUsers} users over ${config.timeWindowHours} hours`,
  //     );
  //     console.log(`📱 Configuration:`, JSON.stringify(config, null, 2));

  //     const result: TestResult = {
  //       totalRequests: 0,
  //       successful: 0,
  //       failed: 0,
  //       offlineSaved: 0,
  //       averageResponseTime: 0,
  //       errors: [],
  //       startTime: Date.now(),
  //       endTime: 0,
  //       responseTimes: [],
  //     };

  //     // Generate test ticket IDs
  //     console.log(`📋 Generating ${config.totalUsers} mock ticket IDs...`);
  //     const ticketIds = await this.generateMockTicketIds(config.totalUsers);

  //     // Calculate delay between requests
  //     const totalMilliseconds = config.timeWindowHours * 60 * 60 * 1000;
  //     const averageDelay = totalMilliseconds / config.totalUsers;

  //     console.log(
  //       `⏱️ Average delay between requests: ${averageDelay.toFixed(2)}ms`,
  //     );

  //     // Clear outbox before starting
  //     try {
  //       const db = await getDatabase();
  //       await db.runAsync("DELETE FROM outbox");
  //       console.log("🧹 Cleared outbox before test");
  //     } catch (error) {
  //       console.log("⚠️ Could not clear outbox:", error);
  //     }

  //     // Process in batches
  //     for (let i = 0; i < ticketIds.length; i += config.batchSize) {
  //       const batch = ticketIds.slice(
  //         i,
  //         Math.min(i + config.batchSize, ticketIds.length),
  //       );

  //       // Process batch concurrently
  //       const batchPromises = batch.map(async (ticketId, index) => {
  //         const actualIndex = i + index;

  //         // Add random delay
  //         const jitter = Math.random() * averageDelay * 0.5;
  //         const delay = Math.max(
  //           10,
  //           averageDelay + (Math.random() > 0.5 ? jitter : -jitter),
  //         );

  //         if (delay > 0) {
  //           await new Promise((resolve) => setTimeout(resolve, delay));
  //         }

  //         const isOfflineSimulated = config.simulateOffline
  //           ? this.simulateNetworkCondition(config.offlinePercentage || 0)
  //           : false;

  //         // We can't easily mock the network check, so we'll just run the real function
  //         // The offline behavior will depend on actual network conditions
  //         const checkInResult = await this.performCheckIn(
  //           ticketId,
  //           config.eventId,
  //           config.checkedInBy,
  //           config.simulateOffline || false,
  //           config.offlinePercentage || 0,
  //         );

  //         // Update results
  //         result.totalRequests++;
  //         result.responseTimes.push(checkInResult.time);

  //         if (checkInResult.success) {
  //           result.successful++;
  //           if (checkInResult.offline) {
  //             result.offlineSaved++;
  //           }
  //         } else {
  //           result.failed++;
  //           result.errors.push({
  //             timestamp: Date.now(),
  //             error: checkInResult.error || "Unknown error",
  //             ticketId,
  //           });
  //         }

  //         // Log progress
  //         if (
  //           result.totalRequests % 1000 === 0 ||
  //           result.totalRequests === config.totalUsers
  //         ) {
  //           const elapsedSeconds = (Date.now() - result.startTime) / 1000;
  //           const rate = result.totalRequests / elapsedSeconds;
  //           console.log(
  //             `📊 Progress: ${result.totalRequests}/${config.totalUsers} (${((result.totalRequests / config.totalUsers) * 100).toFixed(1)}%)`,
  //           );
  //           console.log(
  //             `   Rate: ${rate.toFixed(2)} req/sec, Success: ${result.successful}, Failed: ${result.failed}`,
  //           );
  //           console.log(
  //             `   Avg Response: ${(result.responseTimes.reduce((a, b) => a + b, 0) / result.responseTimes.length).toFixed(2)}ms`,
  //           );
  //         }

  //         return checkInResult;
  //       });

  //       await Promise.all(batchPromises);

  //       // Small delay between batches
  //       if (i + config.batchSize < ticketIds.length) {
  //         await new Promise((resolve) => setTimeout(resolve, 100));
  //       }
  //     }

  //     result.endTime = Date.now();
  //     result.averageResponseTime =
  //       result.responseTimes.length > 0
  //         ? result.responseTimes.reduce((a, b) => a + b, 0) /
  //           result.responseTimes.length
  //         : 0;

  //     return result;
  //   },
  // New function that accepts pre-generated ticket IDs
  async runLoadTestWithTickets(
    config: LoadTestConfig,
    ticketIds: string[],
  ): Promise<TestResult> {
    console.log(
      `🚀 Starting load test for ${ticketIds.length} users over ${config.timeWindowHours} hours`,
    );
    console.log(`📱 Configuration:`, JSON.stringify(config, null, 2));

    const result: TestResult = {
      totalRequests: 0,
      successful: 0,
      failed: 0,
      offlineSaved: 0,
      averageResponseTime: 0,
      errors: [],
      startTime: Date.now(),
      endTime: 0,
      responseTimes: [],
    };

    // Calculate delay between requests
    const totalMilliseconds = config.timeWindowHours * 60 * 60 * 1000;
    const averageDelay = totalMilliseconds / ticketIds.length;

    console.log(
      `⏱️ Average delay between requests: ${averageDelay.toFixed(2)}ms`,
    );

    // Clear outbox before starting
    try {
      const db = await getDatabase();
      await db.runAsync("DELETE FROM outbox");
      console.log("🧹 Cleared outbox before test");
    } catch (error) {
      console.log("⚠️ Could not clear outbox:", error);
    }

    // Process in batches
    for (let i = 0; i < ticketIds.length; i += config.batchSize) {
      const batch = ticketIds.slice(
        i,
        Math.min(i + config.batchSize, ticketIds.length),
      );

      const batchPromises = batch.map(async (ticketId, index) => {
        const jitter = Math.random() * averageDelay * 0.5;
        const delay = Math.max(
          averageDelay + (Math.random() > 0.5 ? jitter : -jitter),
        );

        if (delay > 0 && config.timeWindowHours > 0) {
          await new Promise((resolve) => setTimeout(resolve, delay));
        }

        const checkInResult = await this.performCheckIn(
          ticketId,
          config.eventId,
          config.checkedInBy,
          config.simulateOffline || false,
          config.offlinePercentage || 0,
        );

        result.totalRequests++;
        result.responseTimes.push(checkInResult.time);

        if (checkInResult.success) {
          result.successful++;
          if (checkInResult.offline) {
            result.offlineSaved++;
          }
        } else {
          result.failed++;
          result.errors.push({
            timestamp: Date.now(),
            error: checkInResult.error || "Unknown error",
            ticketId,
          });
        }

        if (
          result.totalRequests % 5 === 0 ||
          result.totalRequests === ticketIds.length
        ) {
          const elapsedSeconds = (Date.now() - result.startTime) / 1000;
          const rate = result.totalRequests / elapsedSeconds;
          console.log(
            `📊 Progress: ${result.totalRequests}/${ticketIds.length} (${((result.totalRequests / ticketIds.length) * 100).toFixed(1)}%)`,
          );
          console.log(
            `   Rate: ${rate.toFixed(2)} req/sec, Success: ${result.successful}, Failed: ${result.failed}`,
          );
        }

        return checkInResult;
      });

      await Promise.all(batchPromises);

      // Small delay between batches
      if (i + config.batchSize < ticketIds.length) {
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
    }

    result.endTime = Date.now();
    result.averageResponseTime =
      result.responseTimes.length > 0
        ? result.responseTimes.reduce((a, b) => a + b, 0) /
          result.responseTimes.length
        : 0;

    return result;
  },
  async testOutboxSyncPerformance() {
    console.log(`🔄 Testing outbox sync performance...`);

    const db = await getDatabase();

    const pendingResult = await db.getAllAsync(
      `SELECT COUNT(*) as count FROM outbox WHERE synced_at IS NULL`,
    );
    const pendingCount = (pendingResult[0] as any)?.count || 0;

    if (pendingCount === 0) {
      console.log("📭 No pending items in outbox");
      return {
        syncedCount: 0,
        totalTime: 0,
        averageTimePerItem: 0,
      };
    }

    const startTime = Date.now();

    try {
      await ticketService.syncPendingCheckIns();
    } catch (error) {
      console.error("❌ Outbox sync failed:", error);
    }

    const endTime = Date.now();

    const remainingResult = await db.getAllAsync(
      `SELECT COUNT(*) as count FROM outbox WHERE synced_at IS NULL`,
    );
    const remainingCount = (remainingResult[0] as any)?.count || 0;
    const syncedCount = pendingCount - remainingCount;

    return {
      syncedCount,
      totalTime: endTime - startTime,
      averageTimePerItem:
        syncedCount > 0 ? (endTime - startTime) / syncedCount : 0,
    };
  },

  async stressTestConcurrent(
    eventId: string,
    checkedInBy: string,
    concurrentUsers: number,
    iterations: number = 5,
  ) {
    console.log(
      `🔥 Stress test with ${concurrentUsers} concurrent users for ${iterations} iterations`,
    );

    const results: any = [];

    for (let i = 0; i < iterations; i++) {
      const ticketIds = await this.generateMockTicketIds(concurrentUsers);

      const startTime = Date.now();

      const promises = ticketIds.map((ticketId) =>
        ticketService.checkInTicket(ticketId, checkedInBy, eventId),
      );

      const batchResults = await Promise.allSettled(promises);

      let successful = 0;
      let failed = 0;
      let offline = 0;

      batchResults.forEach((result: any) => {
        if (result.status === "fulfilled") {
          if (result.value.success) {
            successful++;
            if (result.value.offline) offline++;
          } else {
            failed++;
          }
        } else {
          failed++;
        }
      });

      results.push({
        iteration: i + 1,
        time: Date.now() - startTime,
        successful,
        failed,
        offline,
        total: concurrentUsers,
      });

      console.log(
        `   Iteration ${i + 1}: ${successful}/${concurrentUsers} successful (${offline} offline) in ${Date.now() - startTime}ms`,
      );

      await new Promise((resolve) => setTimeout(resolve, 500));
    }

    return results;
  },

  // Generate report
  generateReport(result: TestResult): string {
    const totalTimeHours =
      (result.endTime - result.startTime) / (1000 * 60 * 60);
    const totalTimeMinutes = (result.endTime - result.startTime) / (1000 * 60);
    const successRate = (result.successful / result.totalRequests) * 100;
    const avgResponse = result.averageResponseTime.toFixed(2);
    const maxResponse = Math.max(...result.responseTimes).toFixed(2);
    const minResponse = Math.min(...result.responseTimes).toFixed(2);
    const p95Response = this.percentile(result.responseTimes, 95).toFixed(2);

    const requestsPerSecond = (
      result.totalRequests /
      ((result.endTime - result.startTime) / 1000)
    ).toFixed(2);

    return `
═══════════════════════════════════════════════════════════════
📊 LOAD TEST REPORT
═══════════════════════════════════════════════════════════════

📈 SUMMARY
───────────────────────────────────────────────
Total Users:        ${result.totalRequests.toLocaleString()}
Time Window:        ${totalTimeHours.toFixed(2)} hours (${totalTimeMinutes.toFixed(2)} minutes)
Success Rate:       ${successRate.toFixed(2)}% (${result.successful.toLocaleString()})
Failed:             ${result.failed.toLocaleString()}
Offline Saved:      ${result.offlineSaved.toLocaleString()}

⚡ PERFORMANCE
───────────────────────────────────────────────
Requests/sec:       ${requestsPerSecond}
Avg Response:       ${avgResponse}ms
Min Response:       ${minResponse}ms
Max Response:       ${maxResponse}ms
95th Percentile:    ${p95Response}ms

📊 DISTRIBUTION
───────────────────────────────────────────────
Response Times:
  • < 100ms:        ${result.responseTimes.filter((t) => t < 100).length}
  • 100-250ms:      ${result.responseTimes.filter((t) => t >= 100 && t < 250).length}
  • 250-500ms:      ${result.responseTimes.filter((t) => t >= 250 && t < 500).length}
  • 500-1000ms:     ${result.responseTimes.filter((t) => t >= 500 && t < 1000).length}
  • > 1000ms:       ${result.responseTimes.filter((t) => t >= 1000).length}

❌ ERRORS (Top 5)
───────────────────────────────────────────────
${result.errors
  .slice(0, 5)
  .map((e, i) => `${i + 1}. ${e.error}`)
  .join("\n")}
${result.errors.length > 5 ? `   ... and ${result.errors.length - 5} more` : ""}

═══════════════════════════════════════════════════════════════
    `;
  },

  percentile(values: number[], percentile: number): number {
    if (values.length === 0) return 0;
    const sorted = [...values].sort((a, b) => a - b);
    const index = Math.ceil((percentile / 100) * sorted.length) - 1;
    return sorted[index];
  },
};
