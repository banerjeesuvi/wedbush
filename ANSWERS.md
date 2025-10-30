## Approach

I implemented a small NestJS service with two REST endpoints:
- POST `/orders/split` to split a total BUY/SELL amount across a provided model portfolio and calculate per-symbol amounts and quantities.
- GET `/orders` to return in-memory historic split orders, most-recent first.

Key elements:
- Portfolio weights can be provided as percentages (~100) or fractions (~1). I normalize them internally.
- Price defaults to a fixed $100 but a per-symbol `price` field in the request overrides it.
- Share quantities are rounded down to a configurable number of decimal places using `SHARE_DECIMALS` (default 3), ensuring we never overspend for BUYs.
- I instrumented response times using a middleware that logs `METHOD PATH STATUS DURATIONms` to the console.
- Execution time is computed as the next local weekday 09:30 (Mon–Fri). If the current time is before 09:30 on a weekday, that same day is used; otherwise the next weekday.
- Historic orders are stored in-memory only and cleared on application restart.

## Assumptions
- Weights may be either percentages or fractions; if weights sum ~100, they are treated as percentages; otherwise they are treated as fractions and normalized by their sum.
- When computing quantities, rounding down (floor) at the configured decimal places is acceptable for both BUY and SELL in this POC.
- The market open calculation does not consider holidays or market half-days; only weekdays at 09:30 local time.
- No authentication or authorization is required for this POC.
- Input validation is basic and implemented without `class-validator` to avoid adding dependencies.

## Challenges
- Designing a flexible input format that supports both percent and fractional weights cleanly, with predictable normalization.
- Ensuring rounding behavior is simple, deterministic, and aligned with not overspending for BUY flows.
- Implementing timing instrumentation without pulling in extra libraries, while keeping logs readable and useful.

## Toward Production
If evolving this into a production service, I would:
- Add robust schema validation (e.g., `class-validator`), strong typing on DTOs, and comprehensive error handling with clear problem details.
- Externalize configuration (12‑factor), and manage secrets/config with a provider (e.g., Vault, AWS SSM).
- Implement authN/authZ (e.g., OAuth2/JWT), rate limiting, request logging with correlation IDs, and structured JSON logs (e.g., pino) shipped to a log pipeline.
- Replace in-memory storage with a persistent store (e.g., Postgres) and add an orders schema with auditing.
- Add observability: metrics (histograms for latency, counters for requests), traces, and health/readiness endpoints.
- Expand market schedule to include real exchanges’ calendars/holidays and timezone handling.
- Add idempotency for POST operations and versioned APIs.
- Comprehensive testing: unit tests for calculation/rounding rules, e2e tests for endpoints and schedules, contract tests.

## LLM Usage
I used an LLM to accelerate:
- Scaffolding NestJS elements (module, controller, service structure) and ensuring idiomatic middleware for timing.
- Drafting the README with concise usage instructions and cURL examples.
- Clarifying edge-case handling language for weights normalization and rounding policies.

The final logic (normalization, rounding, next-market-open computation), endpoint contracts, and configuration approach were reviewed and curated to fit the stated requirements and POC scope.


