import { MARKET_TZ } from "./time.js";

/**
 * When the engine's shared tick (TICK_JOBS) runs (ADR-019). Every tick wakes
 * the Neon database, which then stays up about 5 minutes, so a 15-minute tick
 * around the clock kept it running ~40% of the time and used up the free
 * plan's 100 CU-hours a month. The tick is every 15 minutes only on weekdays
 * 07:00–17:45 ET, which covers the research runs (8:00, 12:00), the session's
 * syncs and the rebalance window, the digest and the weekly letter; every
 * other hour it runs once. The three schedules never fire at the same instant,
 * so a tick's jobs always run in order in one invocation.
 *
 * Read by infra (the Scheduler schedules) and by getHealth (how old the last
 * heartbeat may be). Times are New York wall-clock, so the window follows DST.
 */
export const TICK_SCHEDULE = {
  timezone: MARKET_TZ,
  /** First and last New York hour (inclusive) of the 15-minute tick on weekdays. */
  busyHours: { first: 7, last: 17 },
  expressions: {
    busy: "cron(0/15 7-17 ? * MON-FRI *)",
    weekdayQuiet: "cron(0 0-6,18-23 ? * MON-FRI *)",
    weekendQuiet: "cron(0 * ? * SAT,SUN *)",
  },
} as const;

const partsFmt = new Intl.DateTimeFormat("en-US", { timeZone: MARKET_TZ, weekday: "short", hour: "numeric", hourCycle: "h23" });

/** Minutes between ticks at an instant: 15 on weekdays 07:00–17:59 ET, 60 otherwise. */
export function tickIntervalMinutes(at: Date): 15 | 60 {
  const parts = partsFmt.formatToParts(at);
  const weekday = parts.find((p) => p.type === "weekday")?.value;
  const hour = Number(parts.find((p) => p.type === "hour")?.value);
  const weekend = weekday === "Sat" || weekday === "Sun";
  const { first, last } = TICK_SCHEDULE.busyHours;
  return !weekend && hour >= first && hour <= last ? 15 : 60;
}
