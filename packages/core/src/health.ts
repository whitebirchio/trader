import { and, desc, eq } from "drizzle-orm";
import type { Db } from "./db/client.js";
import { jobRuns } from "./db/schema.js";
import type { TradingEnv } from "./env.js";
import { tickIntervalMinutes } from "./tick-schedule.js";

/**
 * Two missed heartbeats is unhealthy. The tick is every 15 minutes in the
 * weekday busy hours and hourly otherwise (ADR-019), so the allowance is two
 * of the longer interval whenever the last hour touched the quiet schedule:
 * just after 07:00 ET the last beat is the 06:00 one.
 */
export function heartbeatMaxAgeMs(now: Date): number {
  const interval = Math.max(tickIntervalMinutes(now), tickIntervalMinutes(new Date(now.getTime() - 61 * 60_000)));
  return 2 * interval * 60_000;
}

export interface Health {
  env: TradingEnv;
  status: "healthy" | "unhealthy";
  /** Scheduled time of the most recent successful heartbeat. */
  lastHeartbeatAt: Date | null;
  reason?: string;
}

/** Liveness for /healthz. Deliberately reveals nothing about the account or positions. */
export async function getHealth(db: Db, env: TradingEnv, now: Date): Promise<Health> {
  const rows = await db
    .select({ scheduledFor: jobRuns.scheduledFor })
    .from(jobRuns)
    .where(and(eq(jobRuns.job, "heartbeat"), eq(jobRuns.status, "succeeded")))
    .orderBy(desc(jobRuns.scheduledFor))
    .limit(1);
  const last = rows[0]?.scheduledFor ?? null;

  if (!last) {
    return { env, status: "unhealthy", lastHeartbeatAt: null, reason: "no heartbeat recorded yet" };
  }
  const ageMs = now.getTime() - last.getTime();
  if (ageMs > heartbeatMaxAgeMs(now)) {
    const ago = Math.round(ageMs / 60_000);
    return { env, status: "unhealthy", lastHeartbeatAt: last, reason: `last heartbeat ${ago} minutes ago` };
  }
  return { env, status: "healthy", lastHeartbeatAt: last };
}
