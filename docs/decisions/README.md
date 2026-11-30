# Architecture decision records

Why Trader is built the way it is. Each ADR follows the `documentation-and-adrs` template. ADRs are never deleted: when a decision changes, write a new ADR that supersedes the old one. Code comments cite them as `ADR-NNN`.

| ADR | Title | Status | Date |
|---|---|---|---|
| [001](001-workers-neon-hosting.md) | Host on Cloudflare Workers + Neon Postgres | Superseded by 014 | 2026-10-31 |
| [002](002-hexagonal-core.md) | Hexagonal core with thin adapters | Accepted | 2026-10-31 |
| [003](003-claude-owns-strategy-code-owns-risk.md) | Claude owns the strategy; code owns execution and risk | Accepted (70/30 default superseded by 013) | 2026-10-31 |
| [004](004-claude-via-scheduled-mcp-routine.md) | Claude runs as a scheduled routine over MCP; no server-side LLM calls | Accepted | 2026-10-31 |
| [005](005-paper-is-staging.md) | Paper trading is the staging environment; one account per environment | Superseded by 018 (its guard that no staging config reaches a live account stands) | 2026-10-31 |
| [006](006-branch-based-deploys.md) | Branch-based deploys: feature branches → staging, `main` → production | Superseded by 018 | 2026-10-31 |
| [007](007-idempotent-job-runs.md) | Job runs are idempotent per scheduled time | Accepted | 2026-10-31 |
| [008](008-append-only-audit-log.md) | An append-only audit log of every state-changing action | Accepted | 2026-10-31 |
| [009](009-money-as-numeric-and-big.md) | Money is `numeric` in Postgres and `Big` in code, never a JS `number` | Accepted | 2026-10-31 |
| [010](010-wash-sales-are-a-cost.md) | Wash sales are a cost the strategy weighs, not a rule | Accepted | 2026-10-31 |
| [011](011-no-broker-order-tools-for-claude.md) | Claude never gets broker order tools | Accepted | 2026-10-31 |
| [012](012-halts-freeze-owner-resumes.md) | Halts freeze everything; only the owner resumes | Accepted (the drawdown halt's freeze superseded by 017) | 2026-10-31 |
| [013](013-conviction-first-portfolio.md) | A conviction-first portfolio; idle money sits in VTI | Accepted | 2026-11-01 |
| [014](014-run-on-aws-with-cdk.md) | Run the engine on AWS with CDK; keep Neon and Cloudflare DNS/inbound mail | Accepted (schedule amended by 019) | 2026-11-01 |
| [015](015-owner-capital-flows.md) | Owner capital flows are first-class; withdrawals are strategy-funded requests | Accepted | 2026-11-01 |
| [016](016-aggressive-swing-no-day-trades.md) | Aggressive swing trading; no systematic sleeve, no day trades | Accepted | 2026-11-04 |
| [017](017-halts-let-exits-out-resume-rebases.md) | A drawdown halt lets closed theses out, and a resume re-bases the peak | Accepted | 2026-11-10 |
| [018](018-production-is-the-only-deployed-environment.md) | Production is the only deployed environment; paper is a local tool | Accepted | 2026-11-11 |
| [019](019-tick-follows-the-market-day.md) | The tick follows the market day, so Neon's free compute lasts the month | Accepted | 2026-11-30 |
