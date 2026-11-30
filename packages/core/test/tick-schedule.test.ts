import { describe, expect, it } from "vitest";
import { TICK_SCHEDULE, tickIntervalMinutes } from "../src/tick-schedule.js";

/** The hours and days a `cron(min hours dom month dow year)` expression fires on (only the forms TICK_SCHEDULE uses). */
function parse(expression: string): { hours: Set<number>; weekdays: boolean; weekend: boolean } {
  const [, hourField, , , dow] = expression.replace(/^cron\(|\)$/g, "").split(" ");
  const hours = new Set<number>();
  for (const part of hourField!.split(",")) {
    if (part === "*") for (let h = 0; h < 24; h++) hours.add(h);
    else {
      const [from, to] = part.split("-").map(Number);
      for (let h = from!; h <= (to ?? from!); h++) hours.add(h);
    }
  }
  return { hours, weekdays: dow === "MON-FRI", weekend: dow === "SAT,SUN" };
}

describe("TICK_SCHEDULE", () => {
  const schedules = Object.entries(TICK_SCHEDULE.expressions).map(([name, e]) => ({ name, ...parse(e) }));

  it("covers every hour of the week with exactly one schedule, so two ticks never fire at once", () => {
    for (const weekday of [true, false]) {
      for (let h = 0; h < 24; h++) {
        const matching = schedules.filter((s) => (weekday ? s.weekdays : s.weekend) && s.hours.has(h)).map((s) => s.name);
        expect(matching, `${weekday ? "weekday" : "weekend"} ${h}:00`).toHaveLength(1);
      }
    }
  });

  it("ticks every 15 minutes exactly in the busy hours that tickIntervalMinutes reports", () => {
    expect(TICK_SCHEDULE.expressions.busy).toMatch(/^cron\(0\/15 /);
    expect(TICK_SCHEDULE.expressions.weekdayQuiet).toMatch(/^cron\(0 /);
    expect(TICK_SCHEDULE.expressions.weekendQuiet).toMatch(/^cron\(0 /);
    const busy = parse(TICK_SCHEDULE.expressions.busy);
    const { first, last } = TICK_SCHEDULE.busyHours;
    expect([...busy.hours]).toEqual(Array.from({ length: last - first + 1 }, (_, i) => first + i));
  });

  it("covers the rebalance window and the after-close emails with the 15-minute tick", () => {
    // The rebalance plans on a sync at most 15 minutes old (9:45–15:30 ET); the weekly letter goes an hour after the 16:00 close.
    expect(TICK_SCHEDULE.busyHours.first).toBeLessThanOrEqual(8); // the 8:00 research run and its retry checks
    expect(TICK_SCHEDULE.busyHours.last).toBeGreaterThanOrEqual(17);
  });
});

describe("tickIntervalMinutes", () => {
  it("is 15 on weekdays 07:00–17:59 New York time, in both EST and EDT", () => {
    expect(tickIntervalMinutes(new Date("2026-11-30T12:00:00Z"))).toBe(15); // Mon 07:00 EST
    expect(tickIntervalMinutes(new Date("2026-11-30T22:59:00Z"))).toBe(15); // Mon 17:59 EST
    expect(tickIntervalMinutes(new Date("2026-07-06T11:00:00Z"))).toBe(15); // Mon 07:00 EDT
    expect(tickIntervalMinutes(new Date("2026-07-06T21:59:00Z"))).toBe(15); // Mon 17:59 EDT
  });

  it("is 60 overnight and on weekends", () => {
    expect(tickIntervalMinutes(new Date("2026-11-30T11:59:00Z"))).toBe(60); // Mon 06:59 EST
    expect(tickIntervalMinutes(new Date("2026-11-30T23:00:00Z"))).toBe(60); // Mon 18:00 EST
    expect(tickIntervalMinutes(new Date("2026-11-28T15:00:00Z"))).toBe(60); // Sat 10:00 EST
    expect(tickIntervalMinutes(new Date("2026-11-29T15:00:00Z"))).toBe(60); // Sun 10:00 EST
    expect(tickIntervalMinutes(new Date("2026-12-05T01:00:00Z"))).toBe(60); // Fri 20:00 EST (Saturday in UTC)
  });
});
