import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "../src/db/client.js";
import { getHealth, heartbeatMaxAgeMs } from "../src/health.js";
import { runJob } from "../src/jobs.js";
import { createTestDb, deps } from "./helpers.js";

let db: Db;
const t0 = new Date("2026-11-02T14:30:00Z");
const minutes = (n: number) => new Date(t0.getTime() + n * 60_000);

beforeEach(async () => {
  ({ db } = await createTestDb());
});

describe("getHealth", () => {
  it("is unhealthy before any heartbeat", async () => {
    expect(await getHealth(db, "staging", t0)).toEqual({
      env: "staging",
      status: "unhealthy",
      lastHeartbeatAt: null,
      reason: "no heartbeat recorded yet",
    });
  });

  it("is healthy within 30 minutes of the last successful heartbeat", async () => {
    await runJob(deps(db, "staging"), "heartbeat", t0);
    const health = await getHealth(db, "staging", minutes(30));
    expect(health.status).toBe("healthy");
    expect(health.lastHeartbeatAt).toBeInstanceOf(Date);
    expect(health.reason).toBeUndefined();
  });

  it("is unhealthy once the last heartbeat is stale", async () => {
    await runJob(deps(db, "staging"), "heartbeat", t0);
    const health = await getHealth(db, "staging", minutes(90));
    expect(health.status).toBe("unhealthy");
    expect(health.reason).toMatch(/minutes ago/);
  });

  it("allows two hourly beats off-hours (ADR-019)", async () => {
    const saturday = new Date("2026-11-28T15:00:00Z"); // Sat 10:00 ET
    await runJob(deps(db, "staging"), "heartbeat", saturday);
    expect((await getHealth(db, "staging", new Date(saturday.getTime() + 90 * 60_000))).status).toBe("healthy");
    expect((await getHealth(db, "staging", new Date(saturday.getTime() + 121 * 60_000))).status).toBe("unhealthy");
  });

  it("ignores failed heartbeats", async () => {
    await runJob(deps(db, "staging"), "heartbeat", t0, async () => {
      throw new Error("db hiccup");
    });
    expect((await getHealth(db, "staging", minutes(1))).status).toBe("unhealthy");
  });
});

describe("heartbeatMaxAgeMs", () => {
  const ms = (minutes: number) => minutes * 60_000;
  it("is 30 minutes inside the weekday busy hours", () => {
    expect(heartbeatMaxAgeMs(new Date("2026-11-30T15:00:00Z"))).toBe(ms(30)); // Mon 10:00 ET
  });
  it("is 2 hours off-hours, and for the first hour of the busy window", () => {
    expect(heartbeatMaxAgeMs(new Date("2026-11-30T03:00:00Z"))).toBe(ms(120)); // Sun 22:00 ET
    expect(heartbeatMaxAgeMs(new Date("2026-11-30T12:05:00Z"))).toBe(ms(120)); // Mon 07:05 ET: the last beat may be 06:00
    expect(heartbeatMaxAgeMs(new Date("2026-11-30T13:05:00Z"))).toBe(ms(30)); // Mon 08:05 ET
  });
});
