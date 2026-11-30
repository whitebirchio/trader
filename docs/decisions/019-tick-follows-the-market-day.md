# ADR-019: The tick follows the market day, so Neon's free compute lasts the month

## Status
Accepted (Scott, 2026-11-30). Amends ADR-014's schedule ("every 15 min"); the rest of ADR-014 stands.

## Date
2026-11-30

## Context
On 2026-11-30, the last day of the month, Neon emailed that the `trader` project had used all 100 CU-hours of the free plan's monthly compute. Once that happens, inserts, updates and queries can fail until the allowance resets, so the engine can't sync, rebalance or run its stop checks.

The shared tick ran every 15 minutes around the clock (`cron(0/15 * * * ? *)`), and every tick writes to the database (`job_runs`, the heartbeat). Neon suspends an idle compute after 5 minutes, so a tick every 15 minutes kept it running about 40% of the time, nights and weekends included. At 0.25 CU that alone is about 75 CU-hours a month. CI's temporary migration-check branches (153 runs in November), the research runs, the MCP server and the dashboard used the rest.

Nearly nothing the tick does needs 15-minute timing outside the trading day:
- `sync-broker` and `check-events` run only in the session, plus 30 minutes after the close;
- the research runs fire at 8:00 and 12:00 ET, and their retries finish by 14:45;
- the rebalance runs 9:45–15:30 ET on a sync at most 15 minutes old;
- the digest goes about 20 minutes after the close and the weekly letter an hour after it;
- `check-filings` runs hourly anyway, and the Alpha Vantage jobs work to a daily budget.

## Decision
- **The tick runs every 15 minutes on weekdays 07:00–17:45 New York time, and hourly at every other hour.** These are three EventBridge Scheduler schedules in `America/New_York`: `trader-tick-<env>`, `trader-tick-weekday-quiet-<env>` and `trader-tick-weekend-quiet-<env>`. Their hours never overlap, so two ticks never fire at the same instant and a tick's jobs always run in order in one invocation. The expressions live in core (`TICK_SCHEDULE`), where infra reads them and a test checks that every hour of the week has exactly one schedule.
- **`/healthz` follows the cadence.** Two missed beats are still unhealthy: 30 minutes in the busy hours, 2 hours otherwise (`heartbeatMaxAgeMs`).
- **The silence alarm waits for two empty hours in a row**, so a DST change in the hourly schedule can't trip it.
- **The `rebalance` schedule is unchanged.** It already runs only in weekday market hours.

## Consequences
- The compute should be up roughly half as much: about 40% of the time in the busy hours and about 10% otherwise. That's an estimate, to be checked against Neon's usage graph in December.
- Off-hours, things that waited at most 15 minutes now wait up to an hour: urgent emails, withdrawal commands from the dashboard, and the dashboard's pre-market (before 07:00) and after-hours (after 17:45) prices.
- Market holidays that fall on a weekday still get the 15-minute tick. That costs little, and the jobs already gate on Alpaca's calendar.
- If usage keeps growing, Neon's $10/month tier (250 CU-hours) is the fallback. It is a standing cost, so it's the owner's call.
